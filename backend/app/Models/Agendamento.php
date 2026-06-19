<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Agendamento extends Model
{
    protected $table = 'agendamentos';

    protected $fillable = [
        'veiculo_id', 'tipo', 'data', 'hora', 'duracao',
        'status', 'mecanico', 'observacoes',
    ];

    protected $casts = [
        'data'    => 'date:Y-m-d',
        'duracao' => 'integer',
    ];

    public function vehicle()
    {
        return $this->belongsTo(Vehicle::class, 'veiculo_id');
    }
}
