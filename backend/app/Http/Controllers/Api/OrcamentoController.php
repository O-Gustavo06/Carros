<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Orcamento;
use App\Models\OrcamentoItem;
use App\Models\ServiceOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrcamentoController extends Controller
{
    // ── Lista / Pesquisa ─────────────────────────────────────────────────────

    public function index(Request $request): JsonResponse
    {
        $query = Orcamento::with('vehicle.owner')
            ->when($request->filled('status'), fn($q) =>
                $q->where('status', $request->input('status')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $term = $request->input('search');
                $q->whereHas('vehicle', function ($vq) use ($term) {
                    $vq->where('placa', 'like', '%' . strtoupper(preg_replace('/[^A-Z0-9]/i', '', $term)) . '%')
                       ->orWhereHas('owner', fn($oq) => $oq->where('nome', 'like', '%' . $term . '%'));
                });
            })
            ->orderByDesc('created_at');

        $result = $query->paginate(15);
        $result->setCollection(
            $result->getCollection()->map(fn ($orc) => $this->serialize($orc))
        );

        return response()->json($result);
    }

    // ── Criar ────────────────────────────────────────────────────────────────

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'vehicle_id'     => 'required|exists:veiculos,id',
            'status'         => 'sometimes|in:Pendente,Aprovado,Recusado,Convertido',
            'diagnosis'      => 'nullable|string',
            'notes'          => 'nullable|string',
            'payment_method' => 'nullable|string',
            'validade'       => 'nullable|date',
            'valor_total'    => 'nullable|numeric|min:0',
        ]);

        $orc = Orcamento::create([
            'veiculo_id'      => $data['vehicle_id'],
            'status'          => $data['status'] ?? 'Pendente',
            'diagnostico'     => $data['diagnosis'] ?? null,
            'observacoes'     => $data['notes'] ?? null,
            'forma_pagamento' => $data['payment_method'] ?? null,
            'validade'        => $data['validade'] ?? null,
            'valor_total'     => $data['valor_total'] ?? 0,
        ]);

        return response()->json($this->serialize($orc->load('vehicle.owner')), 201);
    }

    // ── Detalhe ──────────────────────────────────────────────────────────────

    public function show(Orcamento $orcamento): JsonResponse
    {
        $orcamento->load('vehicle.owner', 'items');
        return response()->json($this->serialize($orcamento, withItems: true));
    }

    // ── Atualizar ────────────────────────────────────────────────────────────

    public function update(Request $request, Orcamento $orcamento): JsonResponse
    {
        $data = $request->validate([
            'vehicle_id'     => 'sometimes|exists:veiculos,id',
            'status'         => 'sometimes|in:Pendente,Aprovado,Recusado,Convertido',
            'diagnosis'      => 'nullable|string',
            'notes'          => 'nullable|string',
            'payment_method' => 'nullable|string',
            'validade'       => 'nullable|date',
            'valor_total'    => 'nullable|numeric|min:0',
        ]);

        if (isset($data['vehicle_id'])) {
            $orcamento->veiculo_id = $data['vehicle_id'];
        }

        $orcamento->fill(array_filter([
            'status'          => $data['status'] ?? null,
            'diagnostico'     => $data['diagnosis'] ?? null,
            'observacoes'     => $data['notes'] ?? null,
            'forma_pagamento' => $data['payment_method'] ?? null,
            'validade'        => $data['validade'] ?? null,
        ], fn ($v) => $v !== null));

        if (array_key_exists('valor_total', $data) && $data['valor_total'] !== null) {
            $orcamento->valor_total = (float) $data['valor_total'];
        }

        $orcamento->save();

        return response()->json($this->serialize($orcamento->load('vehicle.owner')));
    }

    // ── Deletar ──────────────────────────────────────────────────────────────

    public function destroy(Orcamento $orcamento): JsonResponse
    {
        $orcamento->delete();
        return response()->json(null, 204);
    }

    // ── Adicionar item ───────────────────────────────────────────────────────

    public function addItem(Request $request, Orcamento $orcamento): JsonResponse
    {
        $raw = $request->validate([
            'type'        => 'required|in:Serviço,Peça',
            'description' => 'required|string|max:255',
            'quantity'    => 'required|numeric|min:0.01',
            'unit_price'  => 'required|numeric|min:0',
        ]);

        $quantity   = (float) str_replace(',', '.', (string) $raw['quantity']);
        $unit_price = (float) str_replace(',', '.', (string) $raw['unit_price']);

        $item = OrcamentoItem::create([
            'orcamento_id'   => $orcamento->id,
            'tipo'           => $raw['type'],
            'descricao'      => $raw['description'],
            'quantidade'     => $quantity,
            'valor_unitario' => $unit_price,
            'valor_total'    => $quantity * $unit_price,
        ]);

        $this->recalculate($orcamento);

        return response()->json($this->serializeItem($item), 201);
    }

    // ── Remover item ─────────────────────────────────────────────────────────

    public function removeItem(Orcamento $orcamento, OrcamentoItem $item): JsonResponse
    {
        abort_unless($item->orcamento_id === $orcamento->id, 404);
        $item->delete();
        $this->recalculate($orcamento);
        return response()->json(null, 204);
    }

    // ── Converter em OS ──────────────────────────────────────────────────────

    public function converter(Orcamento $orcamento): JsonResponse
    {
        abort_if($orcamento->status === 'Convertido', 422, 'Orçamento já foi convertido.');
        abort_if($orcamento->status === 'Recusado',   422, 'Não é possível converter um orçamento recusado.');

        $os = DB::transaction(function () use ($orcamento) {
            // Cria a OS na tabela legada
            $osId = DB::table('ordens_servico')->insertGetId([
                'veiculo_id'  => $orcamento->veiculo_id,
                'status'      => 'Aberta',
                'diagnostico' => $orcamento->diagnostico,
                'observacoes' => $orcamento->observacoes,
                'valor_total' => $orcamento->valor_total,
                'data_entrada' => now(),
                'created_at'  => now(),
                'updated_at'  => now(),
            ]);

            // Copia os serviços
            foreach ($orcamento->items()->where('tipo', 'Serviço')->get() as $item) {
                DB::table('servicos')->insert([
                    'ordem_servico_id' => $osId,
                    'descricao'        => $item->descricao,
                    'quantidade'       => $item->quantidade,
                    'valor_unitario'   => $item->valor_unitario,
                    'valor_total'      => $item->valor_total,
                    'created_at'       => now(),
                ]);
            }

            // Copia as peças
            foreach ($orcamento->items()->where('tipo', 'Peça')->get() as $item) {
                $partId = DB::table('pecas')->insertGetId([
                    'nome'        => $item->descricao,
                    'descricao'   => $item->descricao,
                    'valor_venda' => $item->valor_unitario,
                    'created_at'  => now(),
                    'updated_at'  => now(),
                ]);
                DB::table('os_pecas')->insert([
                    'ordem_servico_id' => $osId,
                    'peca_id'          => $partId,
                    'quantidade'       => $item->quantidade,
                    'valor_unitario'   => $item->valor_unitario,
                    'created_at'       => now(),
                ]);
            }

            // Marca o orçamento como convertido
            $orcamento->update([
                'status'           => 'Convertido',
                'ordem_servico_id' => $osId,
            ]);

            return $osId;
        });

        return response()->json(['service_order_id' => $os], 201);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private function recalculate(Orcamento $orcamento): void
    {
        $total = DB::table('orcamento_itens')
            ->where('orcamento_id', $orcamento->id)
            ->selectRaw('COALESCE(SUM(quantidade * valor_unitario), 0) as total')
            ->value('total');

        $orcamento->valor_total = (float) $total;
        $orcamento->save();
    }

    private function serialize(Orcamento $orc, bool $withItems = false): array
    {
        $v = $orc->vehicle;

        $payload = [
            'id'             => $orc->id,
            'status'         => $orc->status,
            'diagnosis'      => $orc->diagnostico,
            'notes'          => $orc->observacoes,
            'payment_method' => $orc->forma_pagamento,
            'validade'       => $orc->validade?->format('Y-m-d'),
            'total'          => (float) $orc->valor_total,
            'created_at'     => $orc->created_at,
            'updated_at'     => $orc->updated_at,
            'vehicle'        => $v ? [
                'id'    => $v->id,
                'plate' => $v->plate,
                'brand' => $v->brand,
                'model' => $v->model,
                'owner' => $v->owner ? ['name' => $v->owner->name] : null,
            ] : null,
        ];

        if ($withItems) {
            $payload['items'] = $orc->items->map(fn ($i) => $this->serializeItem($i))->values();
        }

        return $payload;
    }

    private function serializeItem(OrcamentoItem $item): array
    {
        return [
            'id'          => $item->id,
            'type'        => $item->tipo,
            'description' => $item->descricao,
            'quantity'    => (float) $item->quantidade,
            'unit_price'  => (float) $item->valor_unitario,
            'subtotal'    => (float) $item->valor_total,
        ];
    }
}
