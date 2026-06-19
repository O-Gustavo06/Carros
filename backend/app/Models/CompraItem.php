<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompraItem extends Model
{
    protected $table = 'compra_itens';

    protected $fillable = [
        'compra_id', 'estoque_id', 'descricao', 'quantidade', 'valor_unitario', 'valor_total',
    ];

    protected $casts = [
        'quantidade'     => 'decimal:2',
        'valor_unitario' => 'decimal:2',
        'valor_total'    => 'decimal:2',
    ];

    public function produto()
    {
        return $this->belongsTo(Estoque::class, 'estoque_id');
    }
}
