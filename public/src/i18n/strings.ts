export type Dict = { [key: string]: string | Dict };

export const uiStrings: Dict = {
    places: {
        myPlaces: 'My Places',
        toggleList: 'Toggle places list',
        openGallery: 'Browse all photos',
        visitDate: 'Visit Date: {date}',
        viewAllOne: 'View All {count} Photo',
        viewAllMany: 'View All {count} Photos',
        showAll: 'Show all photos',
        photoAltN: '{name} photo {n}',
        typeHistoric: 'Historic Site',
        typeVacation: 'Vacation',
        typeWork: 'Work',
        typeNature: 'Nature',
        typePlace: 'Place',
    },
    modal: {
        close: 'Close',
        fullscreen: 'Fullscreen',
        loadingImage: 'Loading full-size image...',
        loadingError: 'Error loading image',
        loading360: 'Loading 360° view...',
        loading360Error: 'Error loading 360° viewer',
        dragHint: 'Drag to look around • Scroll to zoom',
        prev: 'Previous photo',
        next: 'Next photo',
        view360: '{name} - 360° View',
        gallery: '{name} - Photo Gallery',
        allPhotos: 'All Photos',
        filterAll: 'All',
        filterPhotos: 'Photos',
        filter360: '360°',
        goToPlace: 'Go to place',
        galleryEmpty: 'No photos match this filter.',
    },
    app: {
        webglMissing: 'The interactive 3D Earth needs WebGL, which is not available in this browser.',
        mapLoading: 'Loading the map...',
        mapUnavailable: 'The map could not be loaded, so here is the portfolio.',
    },
    eggs: {
        astronaut: 'Astronaut speed boost!',
        stars: 'Shooting star shower!',
        oceansGone: 'The oceans are gone.',
        oceansReturn: 'The oceans return.',
        timeWarp: 'Time warp!',
        colorMode: 'Color mode: {mode}',
        fireworks: 'Fireworks!',
        helpTitle: 'Easter Egg Controls',
        helpAstronaut: 'Astronaut speed boost',
        helpStars: 'Shooting star shower',
        helpTime: 'Time warp',
        helpColor: 'Change color mode',
        helpFireworks: 'Fireworks show',
        helpHelp: 'Show this help',
        helpHoldKey: 'Hold',
        morphTitle: 'Earth morph style',
        morph: {
            random: 'Surprise me (default)',
            'cube-zoom': 'Cube',
            scroll: 'Mercator scroll',
            gores: 'Globe maker’s gores',
            peel: 'Orange peel spiral',
            blossom: 'Berghaus blossom',
            dymaxion: 'Fuller’s Dymaxion',
            myriad: 'Myriahedral, 5,120 faces',
            hexagons: 'Hexagon swarm',
            'cube-fade': 'Cube with crossfade',
            classic: 'Classic peel'
        },
        clickSurprises: 'Click anywhere for surprises!',
        tapSurprises: 'Tap a shortcut or anywhere for surprises!',
    },
    corona: {
        show: 'Compare August 1968 with today',
        hide: 'Hide the 1968 comparison',
    },
};

/** German texts of the overlays. The English ones are the content of index.html. */
export const germanStrings: Dict = {
    portfolio: {
        lang: 'Sprache',
        toc: 'Inhalt',
        aboutNav: 'Über mich',
        skillsNav: 'Skills',
        experienceNav: 'Erfahrung',
        educationNav: 'Ausbildung',
        interestsNav: 'Interessen',
        close: 'Portfolio schließen',
        subtitle: 'Full-Stack-Entwickler · WebGL, Geospatial & Forschungsdaten · Deutschland',
        aboutTitle: 'Über mich',
        aboutP1:
            'Ich baue interaktive Webanwendungen, in denen Daten, Karten und 3D zusammenkommen: WebGL-Viewer, geospatiale Oberflächen und die wartbaren Backends dahinter.',
        aboutP2:
            'Bevor ich in die Softwareentwicklung gewechselt bin, war ich jahrelang als Archäologe auf Ausgrabungen in Westasien und Europa tätig und habe dort die Forschungsdatenbanken und digitalen Werkzeuge entworfen, auf die diese Projekte angewiesen waren. Dieser Hintergrund prägt meine Arbeit bis heute: sorgfältig mit sensiblen Daten, vertraut mit komplexen, interkulturellen Teams und neugierig auf die Strukturen unter der Oberfläche.',
        skillsTitle: 'Skills',
        skillFrontend: 'Frontend & 3D',
        skillGeo: 'Geospatial',
        skillBackend: 'Backend & Daten',
        skillOps: 'Prozesse & Betrieb',
        experienceTitle: 'Erfahrung',
        job1Title: 'System Engineer',
        job1Company: 'ESCRIBA AG · Apr 2021 – heute · Berlin / Wuppertal (Remote), Deutschland',
        job1Body: `<ul>
<li>Konzeption, Entwicklung und Wartung individueller Enterprise-Anwendungen über den gesamten Lebenszyklus – von Anforderungsanalyse und technischem Design bis Deployment und Produktivbetrieb</li>
<li>Backend-Logik in Java und Frontend-Features in JavaScript/TypeScript, mit umfangreicher Anpassung und Erweiterung der Low-Code-Plattform AgileApps/ECAP</li>
<li>Analyse und Integration komplexer Drittanbieter-APIs (REST, JSON, XML) sowie SAP-Schnittstellen</li>
<li>Modellierung und Automatisierung komplexer Geschäftsprozesse mit UML &amp; BPMN 2.0 und Umsetzung von Stakeholder-Anforderungen in wartbare technische Lösungen</li>
<li>Konfiguration von Apache-Tomcat-Servern und Fehlersuche über Frontend, Backend, SQL-Datenbanken und Serverinfrastruktur</li>
</ul>`,
        job2Title: 'Wissenschaftliche Hilfskraft (Webentwickler & Repository-Architekt)',
        job2Company: 'Exzellenzcluster Topoi · Dez 2016 – Dez 2018 · Berlin, Deutschland',
        job2Body: `<ul>
<li>Konzeption, Entwicklung und Wartung eines Forschungsdaten-Repositorys für archäologische und räumliche Datensätze mit Python, Django, JavaScript, CSS und Shell-Skripten</li>
<li>Oberflächen für Suche, Filter, Navigation und Verwaltung heterogener Forschungsdaten mit Fokus auf Datenintegrität und langfristige Erhaltung</li>
<li>Unterstützung digitaler Geisteswissenschaften durch die Übersetzung spezialisierter wissenschaftlicher Anforderungen in eigene technische Workflows</li>
</ul>`,
        job3Title: 'Wissenschaftliche Hilfskraft (Vermessung & Datenspezialist)',
        job3Company:
            'Universität Tübingen / Freie Universität Berlin / Deutsches Archäologisches Institut · 2012 – 2019 · Westasien & Europa',
        job3Body: `Mitarbeit an internationalen archäologischen Projekten im Irakischen Kurdistan, im Iran, in Jordanien und Saudi-Arabien sowie an Ausgrabungen der Archäologie der Zeitgeschichte in Deutschland.
<ul>
<li>Systematische Feldbegehungen, GIS-basierte Kartierung und räumliche Datenerfassung unter schwierigen Bedingungen (u. a. Eastern Ḫabur Archaeological Survey in Duhok, Irakisches Kurdistan, und Jiroft Survey in Kerman, Iran)</li>
<li>Ausgrabung und Dokumentation von Orten der NS-Zeit in Berlin (Zwangsarbeiterlager auf dem Tempelhofer Feld und Untersuchungen am ehemaligen Kaiser-Wilhelm-Institut für Anthropologie, menschliche Erblehre und Eugenik) unter strengen Standards für historisch und ethisch sensible Daten</li>
<li>Aufbau und Pflege von Forschungsdatenbanken sowie eigene Werkzeuge (Python, Django, JavaScript, QGIS/ArcGIS) für räumliche Datenverarbeitung und Visualisierung</li>
<li>Verbindung von Kulturerbe-Expertise und technischer Entwicklung zur Unterstützung interdisziplinärer, internationaler Forschungsteams</li>
</ul>`,
        educationTitle: 'Ausbildung',
        edu1Title: 'Geschichte und Kulturen Altvorderasiens (Masterstudiengang)',
        edu1Company:
            'Freie Universität Berlin · 2017 – 2021 · Studienleistungen abgeschlossen; 2021 Wechsel in die Softwareentwicklung',
        edu1Body: `<ul>
<li><strong>Räumliche &amp; computergestützte Methoden:</strong> Fernerkundung und digitale Bildverarbeitung, quantitative Landschaftsmodellierung mit R, GIS-Kartographie und Geländeanalyse, AutoCAD</li>
<li><strong>Soziale und politische Archäologie:</strong> Ungleichheit in frühen komplexen Gesellschaften, Imperialismus und Ideologie</li>
</ul>`,
        edu2Title: 'Altertumswissenschaften (Bachelor of Arts)',
        edu2Company:
            'Freie Universität Berlin · 2015 · Schwerpunkt: Vorderasiatische Archäologie',
        edu2Body: `Grundlagenstudium der Archäologie des Alten Vorderasiens, der materiellen Kultur und der Feldmethoden.
<p class="experience-note">
<strong>Bachelorarbeit („Open Access und Open Data in der Archäologie“):</strong>
Untersuchung von Semantic-Web-Technologien (Linked Open Data, JSON-LD, RDF, XML) für die archäologische Forschung und Entwicklung eines konzeptionellen WebGIS für die Ausgrabungen der nationalsozialistischen Zwangsarbeiterlager auf dem Tempelhofer Feld. Die Arbeit wurde in Reinhard Bernbecks <em>„Materielle Spuren des nationalsozialistischen Terrors: Zu einer Archäologie der Zeitgeschichte“</em> zitiert.
</p>`,
        interestsTitle: 'Interessen & Nebenprojekte',
        interestsP1:
            'Neben der Arbeit baue ich experimentelle 3D-Visualisierungen, erkunde Geodaten, trage zu Open Source bei und lerne weiter neue interaktive Webtechnologien. Abseits des Terminals: Indie-Game-Entwicklung (Godot, Pixel Art), Linolschnitt und Blues- sowie Jazzgitarre.',
        interestsP2: `<strong>Persönliche Forschung &amp; Lektüre:</strong> Theorien der Macht, postkoloniales Denken sowie Geschichte, Sprachen (Kurmandschi, Sorani, Persisch), Kultur und Geopolitik Kurdistans und Westasiens.`,
    },
    showcase: {
        toc: 'Inhalt',
        lang: 'Sprache',
        close: 'Showcase schließen',
        moreNav: 'Weitere Projekte',
        selfNav: 'Diese Website',
        overviewTitle: 'Toolset für Reflectance Transformation Imaging (RTI)',
        overviewText:
            'Ein Open-Source-Toolset für Reflectance Transformation Imaging, ein Verfahren, mit dem im Kulturerbe feinste Oberflächendetails erfasst und sichtbar gemacht werden. Es deckt den gesamten Ablauf ab, von der Aufbereitung der Rohaufnahmen bis zur interaktiven Darstellung im Browser. Die vier folgenden Werkzeuge bilden das Toolset, danach kommen weitere Projekte.',
        viewerSub: 'WebGL-Viewer · Vue · Three.js',
        viewerVideo: 'Kreisende Lichtquelle macht Oberflächendetails im modernRtiViewer sichtbar',
        viewerText:
            'Ein moderner, WebGL-basierter Viewer für RTI-Daten. Er zeigt Bildpyramiden-Ordner, gekachelte pyramidale TIFFs (Cloud Optimized GeoTIFF / COG) und Neural-RTI-Decoder direkt im Browser an, mit Zoom, interaktiver Beleuchtung und Annotationen.',
        dbSub: 'Datenbank & Weboberfläche',
        dbImage: 'rtiDb-Galerie mit einer Liste von RTI-Datensätzen',
        dbText:
            'Datenbank und Weboberfläche zum Katalogisieren, Hochladen und Verwalten von RTI-Datensätzen und Dateien, mit eingebettetem modernRtiViewer, rollenbasiertem Zugriff und wissenschaftlichen Annotationen.',
        prepSub: 'Kommandozeilenwerkzeug · Go',
        prepText:
            'Ein schnelles Kommandozeilenwerkzeug, das PTM-, HSH- und Standardbilder in hierarchische Bildpyramiden-Ordner oder gekachelte pyramidale TIFFs (COG) für die Darstellung im Web umwandelt.',
        neuralSub: 'Experimentelle ML-Pipeline · PyTorch',
        neuralText:
            'Eine experimentelle PyTorch-Pipeline zum Trainieren und Auswerten von Neural-RTI-Modellen. Sie komprimiert räumliche Reflexionsdaten in latente 4-Kanal-Karten und kompakte MLP-Decoder.',
        moreTitle: 'Weitere Projekte',
        moreText:
            'Eigenständige Projekte neben dem RTI-Toolset: Offline-First-Datenerfassung im Feld, eine plattformübergreifende Karten-App und diese Website.',
        hsSub: 'Offline-First-Plattform für Felddaten · Vue 3 · Node.js · CouchDB',
        hsText:
            'Eine Open-Source-Low-Code-Plattform zur Datenerfassung nach dem Offline-First-Prinzip, entwickelt für humanitäre Einsätze in Gebieten mit schwacher Infrastruktur. Sie bietet bidirektionale CouchDB/PouchDB-Synchronisierung, Konfliktlösung, clientseitige Verschlüsselung sensibler Felddaten und mehrsprachige LTR/RTL-Oberflächen.',
        khSub: 'Plattformübergreifende Karten- & Event-App · Kotlin Multiplatform · OpenStreetMap',
        khText:
            'Eine Kotlin-Multiplatform-App zum Entdecken und Kartieren kurdischer Kulturveranstaltungen auf Android, iOS und Desktop. Sie bietet interaktive OpenStreetMap-Karten mit dunklen Kartenstilen, GPS- und Standortfilter, eine Material-3-Oberfläche und ein Ktor-Backend mit SQLite und Admin-CMS.',
        selfTitle: 'Diese Website',
        selfHeading: 'Interaktives Erd-Portfolio',
        selfImage: 'Startbildschirm des Portfolios mit der rotierenden 3D-Erde',
        selfText:
            'Diese Website: Beim Scrollen verwandelt sich ein 3D-Globus in eine flache Karte und geht nahtlos in eine Vektorkarte über, die nach Erbil fliegt, mit Orten, Fotogalerien und 360°-Panoramen.',
    },
};
