<?php

namespace App\Services;

use App\Models\Estoque;
use App\Models\EstoqueMovimentacao;
use App\Models\LancamentoFinanceiro;

class EstoqueService
{
    /**
     * Registra uma SAÍDA de estoque (ex: peça usada em OS).
     * Retorna false se não houver quantidade suficiente.
     */
    public static function saida(
        Estoque $produto,
        int $quantidade,
        string $motivo = 'OS',
        string $referenciaTipo = 'os',
        ?int $referenciaId = null,
        ?string $observacoes = null
    ): bool {
        if ($produto->quantidade < $quantidade) {
            return false;
        }

        $anterior = $produto->quantidade;
        $produto->decrement('quantidade', $quantidade);
        $posterior = $produto->fresh()->quantidade;

        EstoqueMovimentacao::create([
            'estoque_id'          => $produto->id,
            'tipo'                => 'saida',
            'quantidade'          => -$quantidade,
            'quantidade_anterior' => $anterior,
            'quantidade_posterior' => $posterior,
            'motivo'              => $motivo,
            'referencia_tipo'     => $referenciaTipo,
            'referencia_id'       => $referenciaId,
            'observacoes'         => $observacoes,
        ]);

        return true;
    }

    /**
     * Registra uma ENTRADA de estoque (ex: compra).
     */
    public static function entrada(
        Estoque $produto,
        int $quantidade,
        string $motivo = 'Compra',
        string $referenciaTipo = 'compra',
        ?int $referenciaId = null,
        ?string $observacoes = null
    ): void {
        $anterior = $produto->quantidade;
        $produto->increment('quantidade', $quantidade);
        $posterior = $produto->fresh()->quantidade;

        EstoqueMovimentacao::create([
            'estoque_id'          => $produto->id,
            'tipo'                => 'entrada',
            'quantidade'          => $quantidade,
            'quantidade_anterior' => $anterior,
            'quantidade_posterior' => $posterior,
            'motivo'              => $motivo,
            'referencia_tipo'     => $referenciaTipo,
            'referencia_id'       => $referenciaId,
            'observacoes'         => $observacoes,
        ]);
    }

    /**
     * Cria um lançamento financeiro de receita (ex: OS concluída).
     */
    public static function receita(
        float $valor,
        string $descricao,
        string $data,
        ?string $formaPagamento = null,
        string $referenciaTipo = 'os',
        ?int $referenciaId = null
    ): LancamentoFinanceiro {
        return LancamentoFinanceiro::create([
            'tipo'            => 'receita',
            'categoria'       => 'OS',
            'valor'           => $valor,
            'descricao'       => $descricao,
            'data'            => $data,
            'forma_pagamento' => $formaPagamento,
            'status'          => 'confirmado',
            'referencia_tipo' => $referenciaTipo,
            'referencia_id'   => $referenciaId,
        ]);
    }

    /**
     * Cria um lançamento financeiro de despesa (ex: compra de peças).
     */
    public static function despesa(
        float $valor,
        string $descricao,
        string $data,
        ?string $formaPagamento = null,
        string $referenciaTipo = 'compra',
        ?int $referenciaId = null
    ): LancamentoFinanceiro {
        return LancamentoFinanceiro::create([
            'tipo'            => 'despesa',
            'categoria'       => 'Compra',
            'valor'           => $valor,
            'descricao'       => $descricao,
            'data'            => $data,
            'forma_pagamento' => $formaPagamento,
            'status'          => 'confirmado',
            'referencia_tipo' => $referenciaTipo,
            'referencia_id'   => $referenciaId,
        ]);
    }
}
