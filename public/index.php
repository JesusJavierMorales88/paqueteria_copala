<?php
date_default_timezone_set('America/Mexico_City');
// 1. PRIMERO CARGAMOS COMPOSER
require_once __DIR__ . '/../vendor/autoload.php';
/*if (file_exists(__DIR__ . '/../vendor/autoload.php')) {
    echo "El archivo autoload.php SÍ existe en la ruta correcta.<br>";
} else {
    die("ERROR: No existe autoload.php en " . realpath(__DIR__ . '/../'));
}*/

// 2. LUEGO NUESTROS ARCHIVOS
require_once __DIR__ . '/../app/config/database.php';
require_once __DIR__ . '/../app/helpers/response.php';
require_once __DIR__ . '/../app/controllers/PaqueteController.php';
require_once __DIR__ . '/../app/controllers/EntregaController.php';
require_once __DIR__ . '/../app/controllers/ImportController.php';

// ... el resto de tu código (las rutas, etc)

$path   = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path   = str_replace('/seguimiento-paquetes-copala/public', '', $path); // ajusta si tu carpeta se llama distinto
//$path =   str_replace('/seguimiento-paquetes/public', '', $path);
$method = $_SERVER['REQUEST_METHOD'];

// ===== Rutas API =====
if ($path === '/api/import' && $method === 'POST') {
    (new ImportController())->importar();
}

if ($path === '/api/paquetes' && $method === 'GET') {
    (new PaqueteController())->listar();
}

if ($path === '/api/buscar' && $method === 'GET') {
    (new PaqueteController())->buscar();
}

if ($path === '/api/entregar' && $method === 'POST') {
    (new EntregaController())->entregar();
}

if ($path === '/api/cerrar-dia' && $method === 'POST') {
    (new EntregaController())->cerrarDia();
}

// ===== Frontend =====
if ($path === '/' || $path === '' || $path === '/index.php') {
    readfile(__DIR__ . '/views.html');
    exit;
}

// ===== 404 =====
jsonError('Ruta no encontrada', 404);