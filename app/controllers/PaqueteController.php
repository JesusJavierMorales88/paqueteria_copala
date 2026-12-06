<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

class PaqueteController
{
    /*
    public function listar(): void
    {
        $estado = $_GET['estado'] ?? 'pendiente';
        $hoy = date('Y-m-d');

        $sql = "SELECT * FROM paquetes WHERE estado = :estado";
        if ($estado === 'pendiente') {
            $sql .= " AND fecha_registro = :hoy";
        }
        $sql .= " ORDER BY fecha_registro ASC, id ASC";

        $stmt = db()->prepare($sql);
        $stmt->bindValue(':estado', $estado);
        if ($estado === 'pendiente') {
            $stmt->bindValue(':hoy', $hoy);
        }
        $stmt->execute();
        $rows = $stmt->fetchAll();

        foreach ($rows as &$r) {
            $r['dias_antiguedad'] = (int)((strtotime($hoy) - strtotime($r['fecha_registro'])) / 86400);
        }
        jsonOk($rows);
    }
*/
    public function listar(): void
    {
        $estado = $_GET['estado'] ?? 'pendiente';
        $hoy = date('Y-m-d');

        $sql = "SELECT * FROM paquetes WHERE estado = :estado";
        if ($estado === 'pendiente') {
            $sql .= " AND fecha_registro = :hoy";
        }
        $sql .= " ORDER BY fecha_registro ASC, id ASC";

        $stmt = db()->prepare($sql);
        $stmt->bindValue(':estado', $estado);
        if ($estado === 'pendiente') {
            $stmt->bindValue(':hoy', $hoy);
        }
        $stmt->execute();
        $rows = $stmt->fetchAll();

        foreach ($rows as &$r) {
            $r['dias_antiguedad'] = (int)((strtotime($hoy) - strtotime($r['fecha_registro'])) / 86400);
        }
        jsonOk($rows);
    }


    /* 
    REMPLAZADO PO QUE NO BUSCABA EN ENTREGADOS
    public function buscar(): void
    {
        $q = trim($_GET['nombre'] ?? '');
        if ($q === '') jsonError('Parámetro nombre requerido');

        $stmt = db()->prepare(
            "SELECT * FROM paquetes
             WHERE nombre LIKE :q
               AND estado IN ('pendiente','rezago')
             ORDER BY fecha_registro ASC, id ASC"
        );
        $stmt->execute([':q' => "%$q%"]);
        jsonOk($stmt->fetchAll());
    }*/
            public function buscar(): void
    {
        $q = trim($_GET['nombre'] ?? '');
        if ($q === '') jsonError('Parámetro nombre requerido');

        // Busca en TODOS los estados y ordena: pendientes primero, luego rezagos, luego entregados
        $stmt = db()->prepare(
            "SELECT * FROM paquetes
             WHERE nombre LIKE :q
             ORDER BY 
                CASE estado 
                    WHEN 'pendiente' THEN 1 
                    WHEN 'rezago' THEN 2 
                    WHEN 'entregado' THEN 3 
                END ASC, 
                fecha_registro ASC"
        );
        $stmt->execute([':q' => "%$q%"]);
        jsonOk($stmt->fetchAll());
    }
}