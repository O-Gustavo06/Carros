<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Owner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OwnerController extends Controller
{
    private function buildLegacyAddress(array $data, ?Owner $owner = null): ?string
    {
        $street = $data['street'] ?? $owner?->street;
        $number = $data['number'] ?? $owner?->number;
        $neighborhood = $data['neighborhood'] ?? $owner?->neighborhood;
        $complement = $data['complement'] ?? $owner?->complement;

        $parts = array_filter([
            $street,
            $number ? 'Nº ' . $number : null,
            $neighborhood,
            $complement,
        ]);

        return $parts ? implode(', ', $parts) : ($owner?->street ?? null);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Owner::withCount('vehicles');

        if ($request->filled('search')) {
            $search = $request->string('search');
            $query->where(function ($q) use ($search) {
                $q->where('nome', 'like', "%{$search}%")
                  ->orWhere('telefone', 'like', "%{$search}%");
            });
        }

        return response()->json($query->orderBy('nome')->paginate(15));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'         => 'required|string|max:150',
            'phone'        => 'required|string|max:20',
            'street'       => 'nullable|string|max:200',
            'number'       => 'nullable|string|max:20',
            'neighborhood' => 'nullable|string|max:100',
            'complement'   => 'nullable|string|max:100',
            'email'        => 'nullable|email|max:100|unique:clientes,email',
            'cpf'          => 'nullable|string|max:14|unique:clientes,cpf',
        ]);

        $owner = Owner::create([
            'nome' => $data['name'],
            'telefone' => $data['phone'],
            'email' => $data['email'] ?? null,
            'cpf' => $data['cpf'] ?? null,
            'endereco' => $this->buildLegacyAddress($data),
        ]);

        return response()->json($owner, 201);
    }

    public function show(Owner $owner): JsonResponse
    {
        return response()->json($owner->load('vehicles'));
    }

    public function update(Request $request, Owner $owner): JsonResponse
    {
        $data = $request->validate([
            'name'         => 'sometimes|string|max:150',
            'phone'        => 'sometimes|string|max:20',
            'street'       => 'sometimes|nullable|string|max:200',
            'number'       => 'sometimes|nullable|string|max:20',
            'neighborhood' => 'sometimes|nullable|string|max:100',
            'complement'   => 'nullable|string|max:100',
            'email'        => 'sometimes|nullable|email|max:100|unique:clientes,email,' . $owner->id,
            'cpf'          => 'sometimes|nullable|string|max:14|unique:clientes,cpf,' . $owner->id,
        ]);

        $owner->update([
            'nome' => $data['name'] ?? $owner->name,
            'telefone' => $data['phone'] ?? $owner->phone,
            'email' => $data['email'] ?? $owner->email,
            'cpf' => $data['cpf'] ?? $owner->cpf,
            'endereco' => $this->buildLegacyAddress($data, $owner),
        ]);

        return response()->json($owner);
    }

    public function destroy(Owner $owner): JsonResponse
    {
        $owner->delete();
        return response()->json(null, 204);
    }
}
