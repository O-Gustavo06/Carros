<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Compra;
use App\Models\CompraItem;
use App\Services\EstoqueService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CompraController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Compra::with('itens')
            ->when($request->filled('status'), fn($q) => $q->where('status', $request->input('status')))
            ->when($request->filled('search'), fn($q) =>
                $q->where('nota_fiscal', 'like', '%' . $request->input('search') . '%')
                  ->orWhere('fornecedor_nome', 'like', '%' . $request->input('search') . '%'))
            ->orderByDesc('data_compra')
            ->orderByDesc('id');

        $result = $query->paginate(15);
        $result->setCollection(
            $result->getCollection()->map(fn ($c) => $this->serialize($c))
        );

        return response()->json($result);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'fornecedor'             => 'nullable|string|max:255',
            'data_compra'            => 'required|date',
            'nota_fiscal'            => 'nullable|string|max:50',
            'forma_pagamento'        => 'nullable|string|max:100',
            'observacoes'            => 'nullable|string',
            'itens'                  => 'required|array|min:1',
            'itens.*.descricao'      => 'required|string|max:255',
            'itens.*.quantidade'     => 'required|numeric|min:0.01',
            'itens.*.valor_unitario' => 'required|numeric|min:0',
        ]);

        $compra = DB::transaction(function () use ($data) {
            $valorTotal = 0;

            $compra = Compra::create([
                'fornecedor_id'   => null,
                'fornecedor_nome' => $data['fornecedor'] ?? null,
                'data_compra'     => $data['data_compra'],
                'nota_fiscal'     => $data['nota_fiscal'] ?? null,
                'forma_pagamento' => $data['forma_pagamento'] ?? null,
                'observacoes'     => $data['observacoes'] ?? null,
                'status'          => 'Confirmada',
                'valor_total'     => 0,
            ]);

            foreach ($data['itens'] as $itemData) {
                $qty        = (float) $itemData['quantidade'];
                $unitPrice  = (float) $itemData['valor_unitario'];
                $subtotal   = $qty * $unitPrice;
                $valorTotal += $subtotal;

                CompraItem::create([
                    'compra_id'      => $compra->id,
                    'estoque_id'     => null,
                    'descricao'      => $itemData['descricao'],
                    'quantidade'     => $qty,
                    'valor_unitario' => $unitPrice,
                    'valor_total'    => $subtotal,
                ]);
            }

            $compra->update(['valor_total' => $valorTotal]);

            // Lançamento financeiro de despesa
            EstoqueService::despesa(
                valor:          $valorTotal,
                descricao:      'Compra de peças' . ($data['nota_fiscal'] ? ' — NF ' . $data['nota_fiscal'] : ''),
                data:           $data['data_compra'],
                formaPagamento: $data['forma_pagamento'] ?? null,
                referenciaTipo: 'compra',
                referenciaId:   $compra->id
            );

            return $compra;
        });

        return response()->json($this->serialize($compra->load('itens')), 201);
    }

    public function show(Compra $compra): JsonResponse
    {
        return response()->json($this->serialize($compra->load('itens')));
    }

    public function destroy(Compra $compra): JsonResponse
    {
        // Só cancela, não reverte estoque (para não criar inconsistência)
        $compra->update(['status' => 'Cancelada']);
        return response()->json(null, 204);
    }

    private function serialize(Compra $compra): array
    {
        return [
            'id'             => $compra->id,
            'data_compra'    => $compra->data_compra?->format('Y-m-d'),
            'nota_fiscal'    => $compra->nota_fiscal,
            'valor_total'    => (float) $compra->valor_total,
            'status'         => $compra->status,
            'forma_pagamento' => $compra->forma_pagamento,
            'observacoes'    => $compra->observacoes,
            'created_at'     => $compra->created_at,
            'fornecedor'     => $compra->fornecedor_nome,
            'itens' => $compra->itens ? $compra->itens->map(fn ($i) => [
                'id'             => $i->id,
                'estoque_id'     => $i->estoque_id,
                'descricao'      => $i->descricao,
                'quantidade'     => (float) $i->quantidade,
                'valor_unitario' => (float) $i->valor_unitario,
                'subtotal'       => (float) $i->valor_total,
                'produto_nome'   => $i->produto?->nome,
                'produto_codigo' => $i->produto?->codigo,
            ])->values() : [],
        ];
    }
}
