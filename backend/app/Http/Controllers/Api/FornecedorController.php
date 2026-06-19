<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Fornecedor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FornecedorController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Fornecedor::query()
            ->when($request->filled('search'), fn($q) =>
                $q->where('nome', 'like', '%' . $request->input('search') . '%')
                  ->orWhere('cnpj', 'like', '%' . $request->input('search') . '%'))
            ->orderBy('nome');

        return response()->json($query->paginate(20));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nome'        => 'required|string|max:150',
            'cnpj'        => 'nullable|string|max:18|unique:fornecedores,cnpj',
            'telefone'    => 'nullable|string|max:20',
            'email'       => 'nullable|email|max:150',
            'endereco'    => 'nullable|string|max:255',
            'observacoes' => 'nullable|string',
        ]);

        return response()->json(Fornecedor::create($data), 201);
    }

    public function show(Fornecedor $fornecedor): JsonResponse
    {
        return response()->json($fornecedor->load('compras'));
    }

    public function update(Request $request, Fornecedor $fornecedor): JsonResponse
    {
        $data = $request->validate([
            'nome'        => 'sometimes|string|max:150',
            'cnpj'        => 'nullable|string|max:18|unique:fornecedores,cnpj,' . $fornecedor->id,
            'telefone'    => 'nullable|string|max:20',
            'email'       => 'nullable|email|max:150',
            'endereco'    => 'nullable|string|max:255',
            'observacoes' => 'nullable|string',
        ]);

        $fornecedor->update($data);
        return response()->json($fornecedor);
    }

    public function destroy(Fornecedor $fornecedor): JsonResponse
    {
        $fornecedor->delete();
        return response()->json(null, 204);
    }
}
