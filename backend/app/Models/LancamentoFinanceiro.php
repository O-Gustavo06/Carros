<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LancamentoFinanceiro extends Model
{
    protected $table = 'lancamentos_financeiros';

    protected $fillable = [
        'tipo', 'categoria', 'valor', 'descricao', 'data',
        'forma_pagamento', 'status', 'referencia_tipo', 'referencia_id', 'observacoes',
    ];

    protected $casts = [
        'valor' => 'decimal:2',
        'data'  => 'date',
    ];
}
