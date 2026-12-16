<?php
// music/ folder-er gaan-er list (server.py-o eki JSON dey)
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$out = [];
foreach (scandir(__DIR__ . '/music') as $f) {
    if (preg_match('/\.(mp3|m4a|ogg|wav|flac)$/i', $f)) {
        $out[] = ['file' => $f, 'name' => pathinfo($f, PATHINFO_FILENAME), 'url' => 'music/' . rawurlencode($f)];
    }
}
echo json_encode($out);
