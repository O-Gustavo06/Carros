<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Estoque;
use App\Models\LancamentoFinanceiro;
use App\Models\Owner;
use App\Models\ServiceOrder;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $now   = now();
        $mes   = $now->month;
        $ano   = $now->year;
        $inicio = $now->startOfMonth()->toDateString();
        $fim    = $now->endOfMonth()->toDateString();

        // ── Contadores básicos ────────────────────────────────────────────────
        $totalVeiculos  = Vehicle::count();
        $totalClientes  = Owner::count();
        $totalOS        = DB::table('ordens_servico')->count();
        $osAbertas      = DB::table('ordens_servico')->where('status', 'Aberta')->count();
        $osAndamento    = DB::table('ordens_servico')->where('status', 'Em andamento')->count();
        $osConcluidas   = DB::table('ordens_servico')->where('status', 'Concluída')->count();
        $osCanceladas   = DB::table('ordens_servico')->where('status', 'Cancelada')->count();

        // ── Estoque ───────────────────────────────────────────────────────────
        $estoqueTotalItens = Estoque::count();
        $estoqueBaixo      = Estoque::whereColumn('quantidade', '<=', 'quantidade_minima')
                                    ->where('quantidade', '>', 0)->count();
        $estoqueZerado     = Estoque::where('quantidade', 0)->count();
        $alertas           = Estoque::whereColumn('quantidade', '<=', 'quantidade_minima')
                                    ->orderBy('quantidade')
                                    ->limit(5)
                                    ->get(['id', 'codigo', 'nome', 'quantidade', 'quantidade_minima', 'categoria'])
                                    ->map(fn ($e) => [
                                        'id'       => $e->id,
                                        'codigo'   => $e->codigo,
                                        'nome'     => $e->nome,
                                        'estoque'  => $e->quantidade,
                                        'minimo'   => $e->quantidade_minima,
                                        'categoria' => $e->categoria,
                                    ]);

        // ── Financeiro do mês ─────────────────────────────────────────────────
        $receitaMes  = LancamentoFinanceiro::where('tipo', 'receita')
                            ->whereBetween('data', [$inicio, $fim])
                            ->sum('valor');
        $despesaMes  = LancamentoFinanceiro::where('tipo', 'despesa')
                            ->whereBetween('data', [$inicio, $fim])
                            ->sum('valor');
        $lucroMes    = $receitaMes - $despesaMes;

        $receitaAno  = LancamentoFinanceiro::where('tipo', 'receita')
                            ->whereYear('data', $ano)
                            ->sum('valor');
        $despesaAno  = LancamentoFinanceiro::where('tipo', 'despesa')
                            ->whereYear('data', $ano)
                            ->sum('valor');

        // ── OS recentes ───────────────────────────────────────────────────────
        $osRecentes = DB::table('ordens_servico as os')
            ->leftJoin('veiculos as v', 'v.id', '=', 'os.veiculo_id')
            ->leftJoin('clientes as c', 'c.id', '=', 'v.cliente_id')
            ->orderByDesc('os.created_at')
            ->limit(6)
            ->get([
                'os.id', 'os.status', 'os.valor_total', 'os.data_entrada',
                'v.placa', 'v.marca', 'v.modelo',
                'c.nome as cliente_nome',
            ])
            ->map(fn ($os) => [
                'id'           => $os->id,
                'status'       => $os->status,
                'total'        => (float) ($os->valor_total ?? 0),
                'opened_at'    => $os->data_entrada,
                'vehicle_plate' => $os->placa,
                'vehicle_label' => trim("{$os->marca} {$os->modelo}"),
                'client_name'  => $os->cliente_nome,
            ]);

        // ── Faturamento por mês no ano ────────────────────────────────────────
        $porMes = LancamentoFinanceiro::selectRaw('MONTH(data) as mes, tipo, SUM(valor) as total')
            ->whereYear('data', $ano)
            ->groupBy('mes', 'tipo')
            ->get()
            ->groupBy('mes');

        $chartMeses = [];
        for ($m = 1; $m <= 12; $m++) {
            $grupo = $porMes->get($m, collect());
            $chartMeses[] = [
                'mes'     => $m,
                'receita' => (float) ($grupo->firstWhere('tipo', 'receita')?->total ?? 0),
                'despesa' => (float) ($grupo->firstWhere('tipo', 'despesa')?->total ?? 0),
            ];
        }

        return response()->json([
            'veiculos'           => $totalVeiculos,
            'clientes'           => $totalClientes,
            'os_total'           => $totalOS,
            'os_abertas'         => $osAbertas,
            'os_andamento'       => $osAndamento,
            'os_concluidas'      => $osConcluidas,
            'os_canceladas'      => $osCanceladas,
            'estoque_total'      => $estoqueTotalItens,
            'estoque_baixo'      => $estoqueBaixo,
            'estoque_zerado'     => $estoqueZerado,
            'alertas_estoque'    => $alertas,
            'receita_mes'        => (float) $receitaMes,
            'despesa_mes'        => (float) $despesaMes,
            'lucro_mes'          => (float) $lucroMes,
            'receita_ano'        => (float) $receitaAno,
            'despesa_ano'        => (float) $despesaAno,
            'os_recentes'        => $osRecentes,
            'chart_meses'        => $chartMeses,
        ]);
    }
}
