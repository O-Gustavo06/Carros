<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceOrder;
use App\Services\EstoqueService;
use App\Models\Estoque;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ServiceOrderController extends Controller
{
    private function normalizeOrderPayload(Request $request): array
    {
        $normalized = [];

        if ($request->has('vehicle_id')) {
            $normalized['vehicle_id'] = (int) preg_replace('/\D+/', '', (string) $request->input('vehicle_id'));
        }

        if ($request->has('mileage_at_entry')) {
            $normalized['mileage_at_entry'] = (int) preg_replace('/\D+/', '', (string) $request->input('mileage_at_entry'));
        }

        return $normalized;
    }

    public function index(Request $request): JsonResponse
    {
        $query = ServiceOrder::with(['vehicle.owner'])
            ->when($request->filled('vehicle_id'), fn($q) => $q->where('veiculo_id', $request->integer('vehicle_id')))
            ->when($request->filled('status'), fn($q) => $q->where('status', $request->string('status')));

        $orders = $query->orderByDesc('data_entrada')->paginate(15);
        $orders->setCollection(
            $orders->getCollection()->map(fn (ServiceOrder $order) => $this->serializeOrder($order))
        );

        return response()->json($orders);
    }

    public function store(Request $request): JsonResponse
    {
        $request->merge($this->normalizeOrderPayload($request));

        $data = $request->validate([
            'vehicle_id'      => 'required|exists:veiculos,id',
            'status'          => 'sometimes|in:Aberta,Em andamento,Aguardando peça,Concluída,Cancelada',
            'mileage_at_entry' => 'nullable|integer|min:0',
            'diagnosis'       => 'nullable|string',
            'notes'           => 'nullable|string',
            'payment_method'  => 'nullable|string',
        ]);

        $order = ServiceOrder::create([
            'veiculo_id' => $data['vehicle_id'],
            'status' => $data['status'] ?? 'Aberta',
            'km_entrada' => $data['mileage_at_entry'] ?? null,
            'diagnostico' => $data['diagnosis'] ?? null,
            'observacoes' => $data['notes'] ?? null,
            'data_entrada' => now(),
            'valor_total' => 0,
        ]);

        return response()->json($this->serializeOrder($order->load('vehicle.owner')), 201);
    }

    public function show(ServiceOrder $serviceOrder): JsonResponse
    {
        $serviceOrder->load('vehicle.owner');

        return response()->json([
            ...$this->serializeOrder($serviceOrder),
            'items' => $this->listLegacyItems($serviceOrder),
        ]);
    }

    public function update(Request $request, ServiceOrder $serviceOrder): JsonResponse
    {
        $request->merge($this->normalizeOrderPayload($request));

        $data = $request->validate([
            'status'          => 'sometimes|in:Aberta,Em andamento,Aguardando peça,Concluída,Cancelada',
            'mileage_at_entry' => 'nullable|integer|min:0',
            'diagnosis'       => 'nullable|string',
            'notes'           => 'nullable|string',
            'payment_method'  => 'nullable|string',
            'total'           => 'nullable|numeric|min:0',
        ]);

        if (isset($data['status']) && $data['status'] === 'Concluída' && $serviceOrder->closed_at === null) {
            $data['closed_at'] = now();
        }

        $statusAnterior = $serviceOrder->status_label ?? $serviceOrder->status;

        $serviceOrder->update([
            'status'      => $data['status'] ?? $serviceOrder->status,
            'km_entrada'  => $data['mileage_at_entry'] ?? $serviceOrder->mileage_at_entry,
            'diagnostico' => $data['diagnosis'] ?? $serviceOrder->diagnosis,
            'observacoes' => $data['notes'] ?? $serviceOrder->notes,
            'valor_total' => isset($data['total']) ? $data['total'] : $serviceOrder->valor_total,
            'data_saida'  => $data['closed_at'] ?? ($data['status'] ?? null) === 'Concluída' ? ($serviceOrder->closed_at ?? now()) : $serviceOrder->closed_at,
        ]);

        // Ao mudar para "Em andamento": baixa estoque das peças ainda não baixadas
        $novoStatus = $data['status'] ?? null;
        if ($novoStatus === 'Em andamento' && $statusAnterior !== 'Em andamento') {
            $pecasPendentes = DB::table('os_pecas')
                ->where('ordem_servico_id', $serviceOrder->id)
                ->where('estoque_baixado', false)
                ->whereNotNull('estoque_id')
                ->get();

            foreach ($pecasPendentes as $peca) {
                $produto = Estoque::find($peca->estoque_id);
                if ($produto) {
                    $baixou = EstoqueService::saida(
                        produto:        $produto,
                        quantidade:     (int) ceil($peca->quantidade ?? 1),
                        motivo:         'Peça usada em OS #' . $serviceOrder->id,
                        referenciaTipo: 'os',
                        referenciaId:   $serviceOrder->id
                    );
                    if ($baixou) {
                        DB::table('os_pecas')->where('id', $peca->id)->update(['estoque_baixado' => true]);
                    }
                }
            }
        }

        // ── Integração: ao concluir a OS ──────────────────────────────────────
        if (($data['status'] ?? null) === 'Concluída' && isset($data['closed_at'])) {
            $this->finalizarOS($serviceOrder);
        }

        $serviceOrder->load('vehicle.owner');

        return response()->json([
            ...$this->serializeOrder($serviceOrder->fresh()->load('vehicle.owner')),
            'items' => $this->listLegacyItems($serviceOrder),
        ]);
    }

    public function destroy(ServiceOrder $serviceOrder): JsonResponse
    {
        $serviceOrder->delete();
        return response()->json(null, 204);
    }

    // ── Lógica de finalização ─────────────────────────────────────────────────
    private function finalizarOS(ServiceOrder $serviceOrder): void
    {
        // 1. Baixa estoque apenas das peças ainda não baixadas
        $pecas = DB::table('os_pecas')
            ->where('ordem_servico_id', $serviceOrder->id)
            ->where('estoque_baixado', false)
            ->whereNotNull('estoque_id')
            ->get();

        foreach ($pecas as $peca) {
            $produto = Estoque::find($peca->estoque_id);
            if ($produto) {
                EstoqueService::saida(
                    produto:        $produto,
                    quantidade:     (int) ceil($peca->quantidade ?? 1),
                    motivo:         'OS #' . $serviceOrder->id,
                    referenciaTipo: 'os',
                    referenciaId:   $serviceOrder->id
                );
            }
        }

        // 2. Cria lançamento financeiro de receita (evita duplicatas)
        $jaLancado = \App\Models\LancamentoFinanceiro::where('referencia_tipo', 'os')
            ->where('referencia_id', $serviceOrder->id)
            ->where('tipo', 'receita')
            ->exists();

        if (!$jaLancado) {
            $total        = (float) ($serviceOrder->valor_total ?? 0);
            $placa        = $serviceOrder->vehicle?->plate ?? '—';
            $clienteNome  = $serviceOrder->vehicle?->owner?->name ?? '—';

            EstoqueService::receita(
                valor:          $total,
                descricao:      "OS #{$serviceOrder->id} — {$placa} ({$clienteNome})",
                data:           now()->toDateString(),
                formaPagamento: $serviceOrder->observacoes ? null : null,
                referenciaTipo: 'os',
                referenciaId:   $serviceOrder->id
            );
        }
    }

    public function listLegacyItems(ServiceOrder $serviceOrder): array
    {
        $services = DB::table('servicos')
            ->where('ordem_servico_id', $serviceOrder->id)
            ->get()
            ->map(fn ($item) => [
                'id' => 'servico:' . $item->id,
                'service_order_id' => $serviceOrder->id,
                'type' => 'Serviço',
                'description' => $item->descricao,
                'quantity' => (float) ($item->quantidade ?? 1),
                'unit_price' => (float) $item->valor_unitario,
                'subtotal' => (float) ($item->valor_total ?? (($item->quantidade ?? 1) * $item->valor_unitario)),
                'created_at' => $item->created_at,
            ]);

        $parts = DB::table('os_pecas as op')
            ->leftJoin('pecas as p', 'p.id', '=', 'op.peca_id')
            ->where('op.ordem_servico_id', $serviceOrder->id)
            ->get([
                'op.id',
                'op.quantidade',
                'op.valor_unitario',
                'op.created_at',
                'p.nome as peca_nome',
            ])
            ->map(fn ($item) => [
                'id' => 'peca:' . $item->id,
                'service_order_id' => $serviceOrder->id,
                'type' => 'Peça',
                'description' => $item->peca_nome ?? 'Peça #' . $item->id,
                'quantity' => (float) ($item->quantidade ?? 1),
                'unit_price' => (float) $item->valor_unitario,
                'subtotal' => (float) (($item->quantidade ?? 1) * $item->valor_unitario),
                'created_at' => $item->created_at,
            ]);

        return $services
            ->concat($parts)
            ->sortBy('created_at')
            ->values()
            ->map(fn ($item) => collect($item)->except('created_at')->all())
            ->all();
    }

    private function serializeOrder(ServiceOrder $serviceOrder): array
    {
        return [
            ...$serviceOrder->toArray(),
            'status' => $serviceOrder->status_label,
            'vehicle' => $serviceOrder->vehicle,
        ];
    }
}

