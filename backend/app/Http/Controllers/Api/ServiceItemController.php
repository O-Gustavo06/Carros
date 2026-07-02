<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceOrder;
use App\Models\Estoque;
use App\Services\EstoqueService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ServiceItemController extends Controller
{
    private function normalizeItemPayload(Request $request): array
    {
        $normalized = [];

        if ($request->has('quantity')) {
            $quantity = str_replace(',', '.', (string) $request->input('quantity'));
            $normalized['quantity'] = (float) preg_replace('/[^\d.]/', '', $quantity);
        }

        if ($request->has('unit_price')) {
            $unitPrice = str_replace(',', '.', (string) $request->input('unit_price'));
            $normalized['unit_price'] = (float) preg_replace('/[^\d.]/', '', $unitPrice);
        }

        return $normalized;
    }

    public function store(Request $request, ServiceOrder $serviceOrder): JsonResponse
    {
        $request->merge($this->normalizeItemPayload($request));

        $data = $request->validate([
            'type'        => 'required|in:Serviço,Peça',
            'description' => 'required|string|max:255',
            'quantity'    => 'required|numeric|min:0.01',
            'unit_price'  => 'required|numeric|min:0',
            'estoque_id'  => 'nullable|exists:estoque,id',
        ]);

        if ($data['type'] === 'Serviço') {
            $itemId = DB::table('servicos')->insertGetId([
                'ordem_servico_id' => $serviceOrder->id,
                'descricao' => $data['description'],
                'quantidade' => $data['quantity'],
                'valor_unitario' => $data['unit_price'],
                'valor_total' => $data['quantity'] * $data['unit_price'],
                'created_at' => now(),
            ]);

            $itemKey = 'servico:' . $itemId;
        } else {
            $partId = DB::table('pecas')->insertGetId([
                'nome' => $data['description'],
                'descricao' => $data['description'],
                'valor_venda' => $data['unit_price'],
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $itemId = DB::table('os_pecas')->insertGetId([
                'ordem_servico_id' => $serviceOrder->id,
                'peca_id'          => $partId,
                'estoque_id'       => $data['estoque_id'] ?? null,
                'quantidade'       => $data['quantity'],
                'valor_unitario'   => $data['unit_price'],
                'created_at'       => now(),
            ]);

            // Baixa estoque imediatamente se a OS estiver "Em andamento"
            $estoqueId = $data['estoque_id'] ?? null;
            if ($estoqueId && $serviceOrder->status === 'Em andamento') {
                $produto = Estoque::find($estoqueId);
                if ($produto) {
                    $baixou = EstoqueService::saida(
                        produto:        $produto,
                        quantidade:     (int) ceil($data['quantity']),
                        motivo:         'Peça usada em OS #' . $serviceOrder->id,
                        referenciaTipo: 'os',
                        referenciaId:   $serviceOrder->id
                    );
                    if ($baixou) {
                        DB::table('os_pecas')->where('id', $itemId)->update(['estoque_baixado' => true]);
                    }
                }
            }

            $itemKey = 'peca:' . $itemId;
        }

        $serviceOrder->recalculateTotal();

        $item = collect($this->listLegacyItems($serviceOrder))
            ->firstWhere('id', $itemKey);

        return response()->json($item, 201);
    }

    public function update(Request $request, ServiceOrder $serviceOrder, string $item): JsonResponse
    {
        $request->merge($this->normalizeItemPayload($request));

        $data = $request->validate([
            'type'        => 'sometimes|in:Serviço,Peça',
            'description' => 'sometimes|string|max:255',
            'quantity'    => 'sometimes|numeric|min:0.01',
            'unit_price'  => 'sometimes|numeric|min:0',
        ]);

        [$itemType, $itemId] = $this->parseItemKey($item);

        abort_unless($itemType && $itemId, 404);

        if ($itemType === 'servico') {
            DB::table('servicos')
                ->where('id', $itemId)
                ->where('ordem_servico_id', $serviceOrder->id)
                ->update([
                    'descricao' => $data['description'] ?? DB::raw('descricao'),
                    'quantidade' => $data['quantity'] ?? DB::raw('quantidade'),
                    'valor_unitario' => $data['unit_price'] ?? DB::raw('valor_unitario'),
                    'valor_total' => ($data['quantity'] ?? DB::table('servicos')->where('id', $itemId)->value('quantidade') ?? 1)
                        * ($data['unit_price'] ?? DB::table('servicos')->where('id', $itemId)->value('valor_unitario')),
                ]);
        } else {
            $partRow = DB::table('os_pecas')->where('id', $itemId)->where('ordem_servico_id', $serviceOrder->id)->first();
            abort_unless($partRow, 404);

            DB::table('os_pecas')
                ->where('id', $itemId)
                ->update([
                    'quantidade' => $data['quantity'] ?? $partRow->quantidade,
                    'valor_unitario' => $data['unit_price'] ?? $partRow->valor_unitario,
                ]);

            if (isset($data['description'])) {
                DB::table('pecas')->where('id', $partRow->peca_id)->update([
                    'nome' => $data['description'],
                    'descricao' => $data['description'],
                    'updated_at' => now(),
                ]);
            }
        }

        $serviceOrder->recalculateTotal();

        $updatedItem = collect($this->listLegacyItems($serviceOrder))
            ->firstWhere('id', $item);

        abort_unless($updatedItem, 404);

        return response()->json($updatedItem);
    }

    public function destroy(ServiceOrder $serviceOrder, string $item): JsonResponse
    {
        [$itemType, $itemId] = $this->parseItemKey($item);

        abort_unless($itemType && $itemId, 404);

        if ($itemType === 'servico') {
            DB::table('servicos')
                ->where('id', $itemId)
                ->where('ordem_servico_id', $serviceOrder->id)
                ->delete();
        } else {
            $osPeca = DB::table('os_pecas')
                ->where('id', $itemId)
                ->where('ordem_servico_id', $serviceOrder->id)
                ->first();

            abort_unless($osPeca, 404);

            // Restaura estoque se já havia sido baixado
            if ($osPeca->estoque_baixado && $osPeca->estoque_id) {
                $produto = Estoque::find($osPeca->estoque_id);
                if ($produto) {
                    EstoqueService::entrada(
                        produto:        $produto,
                        quantidade:     (int) ceil($osPeca->quantidade ?? 1),
                        motivo:         'Remoção de peça da OS #' . $serviceOrder->id,
                        referenciaTipo: 'os',
                        referenciaId:   $serviceOrder->id
                    );
                }
            }

            DB::table('os_pecas')
                ->where('id', $itemId)
                ->where('ordem_servico_id', $serviceOrder->id)
                ->delete();
        }

        $serviceOrder->recalculateTotal();

        return response()->json(null, 204);
    }

    private function parseItemKey(string $itemKey): array
    {
        $parts = explode(':', $itemKey, 2);

        if (count($parts) !== 2 || ! ctype_digit($parts[1])) {
            return [null, null];
        }

        return [$parts[0], (int) $parts[1]];
    }

    private function listLegacyItems(ServiceOrder $serviceOrder): array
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
}

