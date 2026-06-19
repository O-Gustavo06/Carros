<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LancamentoFinanceiro;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LancamentoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = LancamentoFinanceiro::query()
            ->when($request->filled('tipo'),  fn($q) => $q->where('tipo', $request->input('tipo')))
            ->when($request->filled('mes'),   fn($q) => $q->whereMonth('data', $request->integer('mes')))
            ->when($request->filled('ano'),   fn($q) => $q->whereYear('data', $request->integer('ano')))
            ->when($request->filled('search'), fn($q) =>
                $q->where('descricao', 'like', '%' . $request->input('search') . '%'))
            ->orderByDesc('data')
            ->orderByDesc('id');

        return response()->json($query->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'tipo'            => 'required|in:receita,despesa',
            'categoria'       => 'nullable|string|max:100',
            'valor'           => 'required|numeric|min:0.01',
            'descricao'       => 'required|string|max:255',
            'data'            => 'required|date',
            'forma_pagamento' => 'nullable|string|max:100',
            'status'          => 'sometimes|in:confirmado,pendente',
            'observacoes'     => 'nullable|string',
        ]);

        $lancamento = LancamentoFinanceiro::create($data);
        return response()->json($lancamento, 201);
    }

    public function show(LancamentoFinanceiro $lancamento): JsonResponse
    {
        return response()->json($lancamento);
    }

    public function update(Request $request, LancamentoFinanceiro $lancamento): JsonResponse
    {
        $data = $request->validate([
            'tipo'            => 'sometimes|in:receita,despesa',
            'categoria'       => 'nullable|string|max:100',
            'valor'           => 'sometimes|numeric|min:0.01',
            'descricao'       => 'sometimes|string|max:255',
            'data'            => 'sometimes|date',
            'forma_pagamento' => 'nullable|string|max:100',
            'status'          => 'sometimes|in:confirmado,pendente',
            'observacoes'     => 'nullable|string',
        ]);

        $lancamento->update($data);
        return response()->json($lancamento);
    }

    public function destroy(LancamentoFinanceiro $lancamento): JsonResponse
    {
        $lancamento->delete();
        return response()->json(null, 204);
    }
}
