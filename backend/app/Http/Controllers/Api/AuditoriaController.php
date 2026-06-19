<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Owner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuditoriaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = $request->input('search');

        $query = Owner::with(['vehicles.serviceOrders'])
            ->when($search, fn ($q) => $q
                ->where('nome', 'like', "%{$search}%")
                ->orWhere('telefone', 'like', "%{$search}%")
                ->orWhere('cpf', 'like', "%{$search}%")
            )
            ->orderBy('nome');

        $owners = $query->paginate((int) $request->input('per_page', 20));

        $owners->setCollection(
            $owners->getCollection()->map(fn ($owner) => $this->serializeOwner($owner, full: false))
        );

        return response()->json($owners);
    }

    public function show(int $id): JsonResponse
    {
        $owner = Owner::with(['vehicles.serviceOrders'])
            ->findOrFail($id);

        return response()->json($this->serializeOwner($owner, full: true));
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private function getOsItens(int $osId): array
    {
        // Serviços (tabela servicos)
        $servicos = DB::table('servicos')
            ->where('ordem_servico_id', $osId)
            ->get()
            ->map(fn ($s) => [
                'tipo'           => 'Serviço',
                'descricao'      => $s->descricao,
                'quantidade'     => (float) ($s->quantidade ?? 1),
                'valor_unitario' => (float) ($s->valor_unitario ?? 0),
                'subtotal'       => (float) ($s->valor_total ?? 0),
            ])->toArray();

        // Peças (tabela os_pecas + pecas)
        $pecas = DB::table('os_pecas')
            ->leftJoin('pecas', 'pecas.id', '=', 'os_pecas.peca_id')
            ->leftJoin('estoque', 'estoque.id', '=', 'os_pecas.estoque_id')
            ->where('os_pecas.ordem_servico_id', $osId)
            ->select([
                'os_pecas.quantidade',
                'os_pecas.valor_unitario',
                DB::raw('COALESCE(pecas.nome, estoque.nome, "Peça") as nome'),
            ])
            ->get()
            ->map(fn ($p) => [
                'tipo'           => 'Peça',
                'descricao'      => $p->nome,
                'quantidade'     => (float) ($p->quantidade ?? 1),
                'valor_unitario' => (float) ($p->valor_unitario ?? 0),
                'subtotal'       => round((float)($p->quantidade ?? 1) * (float)($p->valor_unitario ?? 0), 2),
            ])->toArray();

        return array_merge($servicos, $pecas);
    }

    private function serializeOwner(Owner $owner, bool $full = false): array
    {
        $todasOS = collect();

        foreach ($owner->vehicles as $v) {
            foreach ($v->serviceOrders as $os) {
                $itens = $full ? $this->getOsItens($os->id) : [];

                $todasOS->push([
                    'os_id'        => $os->id,
                    'veiculo_id'   => $v->id,
                    'placa'        => $v->plate,
                    'veiculo'      => trim("{$v->brand} {$v->model} {$v->year}"),
                    'status'       => $os->status,
                    'data_entrada' => $os->data_entrada?->format('Y-m-d H:i'),
                    'data_saida'   => $os->data_saida?->format('Y-m-d H:i'),
                    'total'        => (float) ($os->valor_total ?? 0),
                    'km_entrada'   => $os->km_entrada,
                    'diagnostico'  => $os->diagnostico,
                    'observacoes'  => $os->observacoes,
                    'itens'        => $itens,
                ]);
            }
        }

        $todasOS = $todasOS->sortByDesc('data_entrada')->values();
        $ultimaVisita = $todasOS->first();

        return [
            'id'            => $owner->id,
            'nome'          => $owner->name,
            'telefone'      => $owner->phone,
            'email'         => $owner->email,
            'veiculos'      => $owner->vehicles->map(fn ($v) => [
                'id'    => $v->id,
                'placa' => $v->plate,
                'nome'  => trim("{$v->brand} {$v->model} {$v->year}"),
            ])->values(),
            'total_visitas' => $todasOS->count(),
            'ultima_visita' => $ultimaVisita ? $ultimaVisita['data_entrada'] : null,
            'total_gasto'   => $todasOS->where('status', 'Concluída')->sum('total'),
            'historico'     => $todasOS->take($full ? PHP_INT_MAX : 5)->values(),
        ];
    }
}

