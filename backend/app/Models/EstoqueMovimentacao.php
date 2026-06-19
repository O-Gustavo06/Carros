<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EstoqueMovimentacao extends Model
{
    protected $table = 'estoque_movimentacoes';

    protected $fillable = [
        'estoque_id', 'tipo', 'quantidade', 'quantidade_anterior',
        'quantidade_posterior', 'motivo', 'referencia_tipo', 'referencia_id', 'observacoes',
    ];

    public function produto()
    {
        return $this->belongsTo(Estoque::class, 'estoque_id');
    }
}
