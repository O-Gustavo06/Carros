<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Estoque;
use App\Services\EstoqueService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EstoqueController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Estoque::query()
            ->when($request->filled('search'), fn($q) =>
                $q->where('nome', 'like', '%' . $request->input('search') . '%')
                  ->orWhere('codigo', 'like', '%' . $request->input('search') . '%'))
            ->when($request->filled('categoria'), fn($q) =>
                $q->where('categoria', $request->input('categoria')))
            ->orderBy('nome');

        return response()->json($query->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nome'              => 'required|string|max:150',
            'categoria'         => 'nullable|string|max:100',
            'quantidade'        => 'required|integer|min:0',
            'quantidade_minima' => 'nullable|integer|min:0',
            'preco_custo'       => 'nullable|numeric|min:0',
            'preco_venda'       => 'nullable|numeric|min:0',
            'descricao'         => 'nullable|string',
        ]);

        // Cria com código temporário único, depois substitui pelo ID formatado
        $data['codigo'] = 'TEMP_' . uniqid();
        $item = Estoque::create($data);
        $item->codigo = 'P' . str_pad($item->id, 4, '0', STR_PAD_LEFT);
        $item->save();

        return response()->json($item, 201);
    }

    public function show(Estoque $estoque): JsonResponse
    {
        return response()->json($estoque);
    }

    public function update(Request $request, Estoque $estoque): JsonResponse
    {
        $data = $request->validate([
            'nome'              => 'sometimes|string|max:150',
            'categoria'         => 'nullable|string|max:100',
            'quantidade'        => 'sometimes|integer|min:0',
            'quantidade_minima' => 'nullable|integer|min:0',
            'preco_custo'       => 'nullable|numeric|min:0',
            'preco_venda'       => 'nullable|numeric|min:0',
            'descricao'         => 'nullable|string',
        ]);

        $estoque->update($data);

        return response()->json($estoque);
    }

    public function destroy(Estoque $estoque): JsonResponse
    {
        $estoque->delete();
        return response()->json(null, 204);
    }

    /**
     * Movimentação de estoque: entrada (+) ou saída (-)
     */
    public function movimentar(Request $request, Estoque $estoque): JsonResponse
    {
        $data = $request->validate([
            'tipo'        => 'required|in:entrada,saida',
            'quantidade'  => 'required|integer|min:1',
            'observacoes' => 'nullable|string',
        ]);

        if ($data['tipo'] === 'entrada') {
            EstoqueService::entrada(
                produto:        $estoque,
                quantidade:     $data['quantidade'],
                motivo:         'Ajuste manual',
                referenciaTipo: 'manual',
                observacoes:    $data['observacoes'] ?? null
            );
        } else {
            if ($estoque->quantidade < $data['quantidade']) {
                return response()->json(['message' => 'Quantidade insuficiente em estoque.'], 422);
            }
            EstoqueService::saida(
                produto:        $estoque,
                quantidade:     $data['quantidade'],
                motivo:         'Ajuste manual',
                referenciaTipo: 'manual',
                observacoes:    $data['observacoes'] ?? null
            );
        }

        return response()->json($estoque->fresh());
    }

    public function historico(Estoque $estoque): JsonResponse
    {
        $movs = \App\Models\EstoqueMovimentacao::where('estoque_id', $estoque->id)
            ->orderByDesc('created_at')
            ->limit(30)
            ->get();

        return response()->json($movs);
    }
}
