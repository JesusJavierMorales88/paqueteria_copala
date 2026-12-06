<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

use PhpOffice\PhpSpreadsheet\IOFactory;

class ImportController
{
    /*
    public function importar(): void
    {
        if (empty($_FILES['archivo']['tmp_name'])) {
            jsonError('No se recibió archivo');
        }

        try {
            $spreadsheet = IOFactory::load($_FILES['archivo']['tmp_name']);
        } catch (Throwable $e) {
            jsonError('No se pudo leer el Excel: ' . $e->getMessage());
        }

        $rows = $spreadsheet->getActiveSheet()->toArray();
        if (count($rows) < 2) jsonError('El archivo está vacío');

        // Encabezados (nombre, telefono opcional, cantidad opcional)
        $headers   = array_map(fn($h) => strtolower(trim((string)$h)), $rows[0]);
        $idxNombre = array_search('nombre', $headers);
        $idxTel    = array_search('telefono', $headers);
        $idxCant   = array_search('cantidad', $headers);

        if ($idxNombre === false) jsonError('Falta columna obligatoria: nombre');

        $hoy = date('Y-m-d');   // fecha de carga = fecha de registro

        $pdo = db();
        $pdo->beginTransaction();

        $importados = 0;
        $rechazados = [];
        $folioSeq   = $this->siguienteFolioNumero($pdo);

        try {
            $ins = $pdo->prepare(
                "INSERT INTO paquetes
                    (folio, nombre, telefono, notas, fecha_registro, estado)
                 VALUES (:folio, :nombre, :telefono, NULL, :fecha, 'pendiente')"
            );

            for ($i = 1; $i < count($rows); $i++) {
                $row = $rows[$i];
                $rawNombre = trim((string)($row[$idxNombre] ?? ''));
                if ($rawNombre === '') {
                    $rechazados[] = "Fila ".($i+1).": sin nombre";
                    continue;
                }

                // Detectar "(N)" al final del nombre
                $cantidad = 1;
                $nombreLimpio = $rawNombre;
                if (preg_match('/\s*\((\d+)\)\s*$/', $rawNombre, $m)) {
                    $cantidad = max(1, (int)$m[1]);
                    $nombreLimpio = trim(preg_replace('/\s*\(\d+\)\s*$/', '', $rawNombre));
                }

                // Si el Excel trae columna cantidad explícita, prevalece
                if ($idxCant !== false) {
                    $cantCelda = $row[$idxCant] ?? null;
                    if ($cantCelda !== null && $cantCelda !== '' && is_numeric($cantCelda)) {
                        $cantidad = max(1, (int)$cantCelda);
                    }
                }

                if ($nombreLimpio === '') {
                    $rechazados[] = "Fila ".($i+1).": nombre inválido";
                    continue;
                }

                $telefono = $idxTel !== false
                    ? trim((string)($row[$idxTel] ?? ''))
                    : null;

                // Insertar N paquetes con el mismo nombre/fecha, folio distinto
                for ($k = 0; $k < $cantidad; $k++) {
                    
                    $folio = 'A-' . str_pad($folioSeq, 4, '0', STR_PAD_LEFT);
                    $folioSeq++;
                    $ins->execute([
                        ':folio'    => $folio,
                        ':nombre'   => $nombreLimpio,
                        ':telefono' => $telefono !== '' ? $telefono : null,
                        ':fecha'    => $hoy,
                    ]);
                    $importados++;
                }
            }

            $pdo->commit();
            jsonOk([
                'importados' => $importados,
                'rechazados' => $rechazados,
            ]);
        } catch (Throwable $e) {
            $pdo->rollBack();
            jsonError('Error al importar: ' . $e->getMessage(), 500);
        }
    }
*/
    public function importar(): void
    {
        if (empty($_FILES['archivo']['tmp_name'])) {
            jsonError('No se recibió archivo');
        }

        try {
            $spreadsheet = IOFactory::load($_FILES['archivo']['tmp_name']);
        } catch (Throwable $e) {
            jsonError('No se pudo leer el Excel: ' . $e->getMessage());
        }

        $rows = $spreadsheet->getActiveSheet()->toArray();
        if (count($rows) < 2) jsonError('El archivo está vacío');

        // Encabezados (nombre, telefono opcional, cantidad opcional)
        $headers   = array_map(fn($h) => strtolower(trim((string)$h)), $rows[0]);
        $idxNombre = array_search('nombre', $headers);
        $idxTel    = array_search('telefono', $headers);
        $idxCant   = array_search('cantidad', $headers);

        if ($idxNombre === false) jsonError('Falta columna obligatoria: nombre');

        $hoy = date('Y-m-d');   // fecha de carga = fecha de registro

        $pdo = db();
        $pdo->beginTransaction();

        $importados = 0;
        $rechazados = [];
        $folioSeq   = $this->siguienteFolioNumero($pdo);

        try {
            $ins = $pdo->prepare(
                "INSERT INTO paquetes
                    (folio, nombre, telefono, notas, fecha_registro, estado)
                 VALUES (:folio, :nombre, :telefono, NULL, :fecha, 'pendiente')"
            );

            // Preparamos la consulta de validación de duplicados
            $stmtCheck = $pdo->prepare("SELECT id FROM paquetes WHERE nombre = :nombre AND fecha_registro = :hoy LIMIT 1");

            for ($i = 1; $i < count($rows); $i++) {
                $row = $rows[$i];
                $rawNombre = trim((string)($row[$idxNombre] ?? ''));
                if ($rawNombre === '') {
                    $rechazados[] = "Fila ".($i+1).": sin nombre";
                    continue;
                }

                // Detectar "(N)" al final del nombre
                $cantidad = 1;
                $nombreLimpio = $rawNombre;
                if (preg_match('/\s*\((\d+)\)\s*$/', $rawNombre, $m)) {
                    $cantidad = max(1, (int)$m[1]);
                    $nombreLimpio = trim(preg_replace('/\s*\(\d+\)\s*$/', '', $rawNombre));
                }

                // Si el Excel trae columna cantidad explícita, prevalece
                if ($idxCant !== false) {
                    $cantCelda = $row[$idxCant] ?? null;
                    if ($cantCelda !== null && $cantCelda !== '' && is_numeric($cantCelda)) {
                        $cantidad = max(1, (int)$cantCelda);
                    }
                }

                if ($nombreLimpio === '') {
                    $rechazados[] = "Fila ".($i+1).": nombre inválido";
                    continue;
                }

                $telefono = $idxTel !== false
                    ? trim((string)($row[$idxTel] ?? ''))
                    : null;

                // --- NUEVA VALIDACIÓN PARA EVITAR DUPLICADOS ---
                $stmtCheck->execute([':nombre' => $nombreLimpio, ':hoy' => $hoy]);
                if ($stmtCheck->fetch()) {
                    $rechazados[] = "Fila ".($i+1).": '{$nombreLimpio}' ya tiene paquetes registrados hoy. Se ignoró para no duplicar.";
                    continue; // Salta a la siguiente fila del Excel
                }
                // -----------------------------------------------

                // Insertar N paquetes con el mismo nombre/fecha, folio distinto
                for ($k = 0; $k < $cantidad; $k++) {
                    $folio = 'A-' . str_pad($folioSeq, 4, '0', STR_PAD_LEFT);
                    $folioSeq++;
                    $ins->execute([
                        ':folio'    => $folio,
                        ':nombre'   => $nombreLimpio,
                        ':telefono' => $telefono !== '' ? $telefono : null,
                        ':fecha'    => $hoy,
                    ]);
                    $importados++;
                }
            }

            $pdo->commit();
            jsonOk([
                'importados' => $importados,
                'rechazados' => $rechazados,
            ]);
        } catch (Throwable $e) {
            $pdo->rollBack();
            jsonError('Error al importar: ' . $e->getMessage(), 500);
        }
    }
    private function siguienteFolioNumero(PDO $pdo): int
    {
        $max = (int)$pdo->query("SELECT COUNT(*) FROM paquetes")->fetchColumn();
        return $max + 1;
    }
}