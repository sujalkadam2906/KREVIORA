<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        @if (!empty($seoMeta))
            <title inertia>{{ $seoMeta['title'] }}</title>
            @if (!empty($seoMeta['description']))
                <meta name="description" content="{{ $seoMeta['description'] }}">
            @endif
            @if (!empty($seoMeta['robots']))
                <meta name="robots" content="{{ $seoMeta['robots'] }}">
            @endif
            @if (!empty($seoMeta['canonical']))
                <link rel="canonical" href="{{ $seoMeta['canonical'] }}">
            @endif
            <meta property="og:type" content="{{ $seoMeta['og_type'] ?? 'website' }}">
            <meta property="og:title" content="{{ $seoMeta['og_title'] ?? $seoMeta['title'] }}">
            @if (!empty($seoMeta['og_description']))
                <meta property="og:description" content="{{ $seoMeta['og_description'] }}">
            @endif
            @if (!empty($seoMeta['canonical']))
                <meta property="og:url" content="{{ $seoMeta['canonical'] }}">
            @endif
            @if (!empty($seoMeta['og_image']))
                <meta property="og:image" content="{{ $seoMeta['og_image'] }}">
                <meta name="twitter:card" content="summary_large_image">
            @else
                <meta name="twitter:card" content="summary">
            @endif
            @if (!empty($seoMeta['favicon']))
                <link rel="icon" href="{{ $seoMeta['favicon'] }}">
            @endif
            @if (!empty($seoMeta['json_ld']))
                <script type="application/ld+json">{!! \Illuminate\Support\Js::encode($seoMeta['json_ld']) !!}</script>
            @endif
        @else
            <title inertia>{{ config('app.name', 'Laravel') }}</title>
        @endif

        <!-- Anti-flash theme initialization (Isolated for platform dashboard vs customer published websites) -->
        <script>
            (function() {
                try {
                    var path = window.location.pathname || '';
                    if (path.indexOf('/sites/') === 0 || document.querySelector('meta[property="og:url"]')) {
                        // Public customer sites isolate their own website theme tokens
                        document.documentElement.removeAttribute('data-theme');
                    } else {
                        var theme = localStorage.getItem('verityweb_theme') || 'executive-light';
                        document.documentElement.setAttribute('data-theme', theme);
                    }
                } catch (e) {
                    document.documentElement.setAttribute('data-theme', 'executive-light');
                }
            })();
        </script>

        <!-- Fonts: KREVIORA Platform (Manrope, Inter, Red Hat Mono, Material Symbols) & Customer Website Design Themes (Cinzel, DM Serif, Inter, Outfit, Playfair, Plus Jakarta Sans) -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&family=Red+Hat+Mono:wght@400;500;600&family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=cinzel:400,600,700|dm-serif-display:400|figtree:400,500,600|inter:400,500,600,700|outfit:400,500,600|playfair-display:400,600,700|plus-jakarta-sans:400,500,600,700&display=swap" rel="stylesheet" />

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/Pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
