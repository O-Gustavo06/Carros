<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Agendamento;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AgendamentoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Agendamento::with('vehicle.owner')
            ->when($request->filled('data_inicio'), fn($q) =>
                $q->where('data', '>=', $request->input('data_inicio')))
            ->when($request->filled('data_fim'), fn($q) =>
                $q->where('data', '<=', $request->input('data_fim')))
            ->when($request->filled('status'), fn($q) =>
                $q->where('status', $request->input('status')))
            ->orderBy('data')
            ->orderBy('hora');

        $items = $query->get()->map(fn ($ag) => $this->serialize($ag));

        return response()->json(['data' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'vehicle_id'  => 'nullable|exists:veiculos,id',
            'tipo'        => 'required|string|max:100',
            'data'        => 'required|date_format:Y-m-d',
            'hora'        => 'required|date_format:H:i',
            'duracao'     => 'nullable|integer|min:15',
            'status'      => 'sometimes|in:Agendado,Confirmado,Em andamento,Concluído,Cancelado',
            'mecanico'    => 'nullable|string|max:150',
            'observacoes' => 'nullable|string',
        ]);

        $ag = Agendamento::create([
            'veiculo_id'  => $data['vehicle_id'] ?? null,
            'tipo'        => $data['tipo'],
            'data'        => $data['data'],
            'hora'        => $data['hora'],
            'duracao'     => $data['duracao'] ?? 60,
            'status'      => $data['status'] ?? 'Agendado',
            'mecanico'    => $data['mecanico'] ?? null,
            'observacoes' => $data['observacoes'] ?? null,
        ]);

        return response()->json($this->serialize($ag->load('vehicle.owner')), 201);
    }

    public function show(Agendamento $agendamento): JsonResponse
    {
        return response()->json($this->serialize($agendamento->load('vehicle.owner')));
    }

    public function update(Request $request, Agendamento $agendamento): JsonResponse
    {
        $data = $request->validate([
            'vehicle_id'  => 'nullable|exists:veiculos,id',
            'tipo'        => 'sometimes|string|max:100',
            'data'        => 'sometimes|date_format:Y-m-d',
            'hora'        => 'sometimes|date_format:H:i',
            'duracao'     => 'nullable|integer|min:15',
            'status'      => 'sometimes|in:Agendado,Confirmado,Em andamento,Concluído,Cancelado',
            'mecanico'    => 'nullable|string|max:150',
            'observacoes' => 'nullable|string',
        ]);

        if (isset($data['vehicle_id'])) {
            $agendamento->veiculo_id = $data['vehicle_id'];
        }

        $agendamento->fill(array_filter([
            'tipo'        => $data['tipo'] ?? null,
            'data'        => $data['data'] ?? null,
            'hora'        => $data['hora'] ?? null,
            'duracao'     => $data['duracao'] ?? null,
            'status'      => $data['status'] ?? null,
            'mecanico'    => $data['mecanico'] ?? null,
            'observacoes' => $data['observacoes'] ?? null,
        ], fn ($v) => $v !== null));

        $agendamento->save();

        return response()->json($this->serialize($agendamento->load('vehicle.owner')));
    }

    public function destroy(Agendamento $agendamento): JsonResponse
    {
        $agendamento->delete();
        return response()->json(null, 204);
    }

    private function serialize(Agendamento $ag): array
    {
        $v = $ag->vehicle;
        return [
            'id'           => $ag->id,
            'vehicle_id'   => $ag->veiculo_id,
            'tipo'         => $ag->tipo,
            'data'         => $ag->data?->format('Y-m-d'),
            'hora'         => $ag->hora,
            'duracao'      => $ag->duracao,
            'status'       => $ag->status,
            'mecanico'     => $ag->mecanico,
            'observacoes'  => $ag->observacoes,
            'created_at'   => $ag->created_at,
            'vehicle'      => $v ? [
                'id'    => $v->id,
                'plate' => $v->plate,
                'brand' => $v->brand,
                'model' => $v->model,
                'owner' => $v->owner ? ['name' => $v->owner->name] : null,
            ] : null,
        ];
    }
}
