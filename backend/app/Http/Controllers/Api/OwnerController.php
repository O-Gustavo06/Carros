<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Owner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OwnerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Owner::withCount('vehicles');

        if ($request->filled('search')) {
            $search = $request->string('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        return response()->json($query->orderBy('name')->paginate(15));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'         => 'required|string|max:150',
            'phone'        => 'required|string|max:20',
            'street'       => 'required|string|max:200',
            'number'       => 'required|string|max:20',
            'neighborhood' => 'required|string|max:100',
            'complement'   => 'nullable|string|max:100',
        ]);

        $owner = Owner::create($data);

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
            'street'       => 'sometimes|string|max:200',
            'number'       => 'sometimes|string|max:20',
            'neighborhood' => 'sometimes|string|max:100',
            'complement'   => 'nullable|string|max:100',
        ]);

        $owner->update($data);

        return response()->json($owner);
    }

    public function destroy(Owner $owner): JsonResponse
    {
        $owner->delete();
        return response()->json(null, 204);
    }
}
