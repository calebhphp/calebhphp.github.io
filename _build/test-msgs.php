<?php
// Como rodar (na raiz, depois de gerar o site): C:\php83\php.exe _build/test-msgs.php
// Confere toda mensagem de WhatsApp das páginas geradas e a paridade de chaves entre os 3 idiomas. Sai com código 1 se algo falhar.
$root = dirname(__DIR__);
$data = ['pt' => require __DIR__.'/data.php', 'en' => require __DIR__.'/data-en.php', 'es' => require __DIR__.'/data-es.php'];
$ui = require __DIR__.'/ui.php';
$number = $data['pt']['site']['whatsapp'];
$fail = [];

// 1. Mensagens nas páginas geradas (prumo/ e concha/ vêm de outros projetos)
$skip = ['prumo', 'concha', '_antes', '_depois', '_logo', '_melhorias', '_build', 'node_modules', '.git'];
$it = new RecursiveIteratorIterator(new RecursiveCallbackFilterIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS), function ($f) use ($skip, $root) {
    $rel = ltrim(str_replace('\\', '/', substr($f->getPathname(), strlen($root))), '/');
    return !in_array(explode('/', $rel)[0], $skip, true);
}));
$links = 0;
foreach ($it as $f) {
    if (!str_ends_with($f->getFilename(), '.html')) continue;
    $rel = ltrim(str_replace('\\', '/', substr($f->getPathname(), strlen($root))), '/');
    $lang = str_starts_with($rel, 'en/') ? 'en' : (str_starts_with($rel, 'es/') ? 'es' : 'pt');
    $html = file_get_contents($f->getPathname());
    if (preg_match_all('/<a\b[^>]*data-wa=[^>]*>/', $html, $m)) foreach ($m[0] as $a) if (!str_contains($a, 'href=')) $fail[] = "$rel: link com data-wa sem href";
    if (!preg_match_all('/https:\/\/wa\.me\/(\d*)\?text=([^"\'&<\s]*)/', $html, $m, PREG_SET_ORDER)) continue;
    foreach ($m as [, $num, $text]) {
        $msg = rawurldecode(html_entity_decode($text));
        if ($msg === '' ) continue; // montada em JS (exemplos e prévias): coberta pelo teste em navegador
        $links++;
        $toMatheus = (bool) preg_match('/Matheus/u', $msg);
        $bad = [];
        if ($num === '' && $toMatheus) $bad[] = 'sem número';
        if ($num !== '' && $num !== $number) $bad[] = "número $num diferente de $number";
        if (preg_match('/[{}]/', $msg)) $bad[] = 'chave sobrando';
        if (substr_count($msg, '(') !== substr_count($msg, ')')) $bad[] = 'parêntese aberto';
        if (preg_match('/um negócio \(|a business \(|un negocio \(/u', $msg)) $bad[] = 'ramo entre parênteses';
        if (str_contains($msg, '  ')) $bad[] = 'espaço duplo';
        if (preg_match('/\.\./', $msg)) $bad[] = 'ponto duplo';
        if (!preg_match('/[.!?)]$/u', trim($msg))) $bad[] = 'sem pontuação final';
        if ($lang !== 'pt' && preg_match('/\b(Olá|Tenho|Quero|seu site)\b/u', $msg)) $bad[] = "português em página $lang";
        if ($lang === 'pt' && preg_match('/\b(Hi Matheus|Hola)\b/u', $msg)) $bad[] = 'outro idioma em página pt';
        if ($bad) $fail[] = "$rel: [".implode(', ', $bad)."] $msg";
    }
}

// 2. Paridade de chaves entre idiomas
function keysOf(array $a, string $p = ''): array { $o = []; foreach ($a as $k => $v) { if (is_int($k)) continue; $o[] = $p.$k; if (is_array($v)) $o = array_merge($o, keysOf($v, $p.$k.'.')); } return $o; }
// Só existem em PT de propósito: nota dos exemplos e bloco de produtos nas páginas de nicho. 'slugs' só existe em EN e ES.
$ptOnly = '/^(demo_note|niche\.prod_)/';
$base = keysOf($ui['pt']);
foreach (['en', 'es'] as $l) {
    $other = keysOf($ui[$l]);
    foreach (array_diff($base, $other) as $k) if (!preg_match($ptOnly, $k)) $fail[] = "ui.php: falta '$k' em $l";
    foreach (array_diff($other, $base) as $k) if (!preg_match('/^slugs(\.|$)/', $k)) $fail[] = "ui.php: '$k' existe em $l e falta em pt";
}
foreach (['en', 'es'] as $l) {
    foreach (['services', 'packages'] as $sec) foreach (array_diff(array_keys($data['pt'][$sec]), array_keys($data[$l][$sec])) as $k) $fail[] = "data ($l): falta $sec '$k'";
    foreach ($data['pt']['services'] as $k => $s) foreach (array_diff(array_keys($s), array_keys($data[$l]['services'][$k] ?? [])) as $field) $fail[] = "data ($l): serviço '$k' sem o campo '$field'";
}
foreach ($data as $l => $d) {
    foreach ($d['services'] as $k => $s) if (empty($s['wa_obj'])) $fail[] = "data ($l): serviço '$k' sem wa_obj (texto da mensagem de WhatsApp)";
    foreach ($d['niches'] as $k => $n) if (empty($n['who'])) $fail[] = "data ($l): nicho '$k' sem who (texto da mensagem de WhatsApp)";
}

$fail = array_values(array_unique($fail));
if ($fail) { echo implode("\n", $fail)."\n\nFALHOU: ".count($fail)." problema(s) em $links mensagens.\n"; exit(1); }
echo "OK: $links mensagens de WhatsApp e paridade de chaves sem problema.\n";
