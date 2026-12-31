# Prinsessenkasteel

`games/prinses.html` is alleen de pagina-schil: HUD, de overlays (HTML) en de `<link>`/`<script>`-tags.
De code staat in deze map.

## Indeling

```
js/core.js      constanten, state, prinses-SVG (met kapsels), look, el/place/addObj
js/overlay.js   overlay-register (registerOverlay, overlayOpen, Escape) en hulpjes in overlays (ovFly, ovCheer, bounceEl, near)
js/audio.js     geluiden die meerdere kamers gebruiken (startNoise/stopNoise, playLullaby)
js/world.js     kamer-register (defineRoom), WINGS (verdiepingen), scenes, setScene, deur
js/engine.js    edelstenen, bewegen, glitter, camera/main loop, tweens, poes
js/wand.js      toverstaf-spreuken
js/outside.js   buiten: plein, tuin, vijver, eenhoorn, speeltuin, theehuis, meer + bootje
js/piraten.js   piratenbaai (achter het meer, alleen met het bootje): piratenschip + avontuur (verrekijker, varen, schatkaart, graven)
js/unicornstyle.js  eenhoorn-verkleedkist: de look van de eenhoorn (unicornSVG in outside.js)
js/unicorncare.js   eenhoorn verzorgen (verzorgemmer op de weide): modder eraf wassen, blaadjes uit de manen borstelen,
                    appel/wortel, drinken en aaien; aantal keer in noor-prinses-eenhoornzorg
js/vissen.js    vissen bij de vijver (hengel naast de vijver): tik in het water = haakje erheen, een vis bijt, dobber onder =
                snel tikken om op te halen; vangst in de emmer (aantikken = vrijlaten) en de verzamelrij; in noor-prinses-vissen
js/sea.js       onder water
js/village.js   het dorp: huisjes, koets
js/kaartjes.js  kaartjes voor koets, trein, bootje, bus en raket: kaartjesautomaat (addTicketMachine, bij elk vertrekpunt),
                needTicket(type, node, go) knipt een kaartje of wijst naar de automaat; bewaard in noor-prinses-kaartjes
js/dorp/*.js    dorpsplein, markt (boodschappen + betalen), albert heijn (mandje pakken, zelf kiezen uit de schappen,
                kassa: zelf het goede aantal muntjes op het schaaltje leggen, bonnetje tikken = alles in de tas), ijssalon (ijsjes maken), pizzeria (pizza bakken zoals de klant wil:
                deeg, saus smeren, kaas, beleg tellen, oven, snijden), bloemenwinkel (boeket voor Mama), kinderboerderij (eieren rapen),
                station (filmische treinrit langs het hele koninkrijk), spookhuis (spookjes zoeken met de zaklamp),
                moestuin (zaaien, water geven, oogsten), pluktuin (bloemen plukken voor een boeket),
                vlinderkas (rupsjes voeren, cocon, vlinders laten uitkomen),
                kermis (eendjes vissen, grijpmachine, suikerspin, reuzenrad),
                autowasstraat (vieze auto nat spuiten, zeep erop wrijven, borstels, afspoelen, droogblazen; in noor-prinses-autowas)
                ijsbaan (zelf schaatsen: tik/veeg op het ijs, sterretjes pakken, 10 = medaille in noor-prinses-schaatsen,
                pirouette en sprongetje, een pinguïn schaatst mee; koek-en-zopie: warme chocomelk maken)
                strand (hooghouden met de strandbal; de zeehond kopt hem terug)
                bioscoop (popcorn maken: maïs, machine aan, scheppen, smaakje; dan een film kiezen en kijken met het licht uit)
js/dierentuin.js   de dierentuin: bus (addBus, vanaf het strand), dierengeluiden, zooToss/zooAnim
js/dierentuin/*.js ingang, apenhuis, savanne (voederkar: "Wie eet wat?"), stokstaartjes (uit holletjes in allerlei kleuren,
                   ook glitter/regenboog/sterren; album aan de muur, wachter op de rots), pinguins, olifanten
js/ruimte.js       de ruimte: raket (addRocket), poezenplaneten (catPlanetHTML), miauw/spinnen
js/ruimte/*.js     maan, spiraal (erin = ergens anders in de ruimte uitkomen), poezenplaneten ("Poesjes naar huis"),
                   ruimtehaven (ruimtereis: sterrenkaart → zelf de raket sturen → landen op 6 planeten + paspoort)
js/sky.js       het wolkenrijk: gouden wolk buiten, aankomst, regenboogglijbaan terug
js/wolken/*.js  wolkenpoort, weermakerij (weer maken), wolkenkasteel (wolkjes kijken), regenboogmakerij (regenboog schilderen), raketwolk (raket naar de ruimte)
js/rooms/*.js   één bestand per kamer: defineRoom({ key, name, icon, build(x) }) + de activiteit
                js/rooms/pyjama.js: "Klaar voor bed" vanuit de kledingkast in de slaapkamer (uitkleden, opruimen in de wasmand,
                pyjama aan, naar bed); de pyjama zit in de prinses-SVG (.pjt/.pjp/.pjc) en gaat aan met klassen pj-* op .princess
                js/rooms/kalender.js: Noors eigen kalender aan de muur van de slaapkamer: de echte datum, een maand per blad, en
                stickers (KAL_STICKERS: verjaardag, school, BSO, opa en oma, ...) die je op dagen plakt (tik-tik of slepen);
                feestdagen staan licht voorgedrukt (kalPrinted, Pasen wordt uitgerekend); in noor-prinses-kalender
                js/rooms/werkkamer.js: computer om op te "werken" (mailtjes beantwoorden, woordjes typen, videobellen); Papa werkt er soms zelf (parentStartWork in js/parents.js)
                js/rooms/ranjakamer.js: ranja maken (siroopjes kiezen = kleuren mengen, water, roeren, ijs, opdrinken)
                js/rooms/smoothiebar.js: smoothies maken (fruit + melk/yoghurt in de blender, mixknop ingedrukt houden, inschenken, toppings)
                js/rooms/broodjeskamer.js: broodje maken (boterham kiezen, met je vinger smeren, beleg uit de koelkast, hagelslag),
                hap voor hap opeten, dan het bord in de vaatwasser (deur, aan, programma, start); aantal in noor-prinses-broodjes
                js/rooms/babykamer.js: zorgen voor de baby (BB_ACTS: pap, melk, luier, badje, spelen, slapen met een zelfgekozen knuffel);
                bbFigure tekent hem als SVG; wat hij echt nodig had laat hem groeien (BB_STAGES) tot hij net zo groot is als Noor;
                groei, wensen en knuffel in noor-prinses-baby
                js/rooms/wasruimte.js: de was doen (vieze was in de machine, zeep, wassen, ophangen tot de zon hem droogt) en dan
                sokken bij elkaar zoeken; aantal wasjes in noor-prinses-was
                js/rooms/vlaggentoren.js: helemaal bovenin (het Torentje): eigen vlag maken (patroon, kleuren, plaatje) en hijsen;
                hij wappert dan ook op de torens buiten (applyFlag zet --flag-bg/--flag-sym en .my-flag op :root); in noor-prinses-vlag
                js/rooms/duiventil.js: brief sturen met de postduif (naar wie, welk plaatje), hij komt terug met een cadeautje
                js/rooms/schermkamers.js: twee kamers (dierenkamer, mensenkamer) met een groot scherm; tik een dier of mens aan
                en hij springt uit het scherm en loopt echt door de kamer (SK_ANIMALS, SK_PEOPLE; mensen met alleen een hoofd-emoji
                krijgen een getekend lijfje); de afstandsbediening stuurt ze terug in het scherm
                js/rooms/gymzaal.js: de prinses gymt zelf (state.anim + tween): trampoline met salto, klimtouw met bel,
                evenwichtsbalk, ringen en radslagen op de mat; daarna drie tienen van de jury; aantal in noor-prinses-gym
                js/rooms/breikamer.js: zelf breien (heen en weer vegen of tikken = steek voor steek), wol kiezen, plaatje inbreien,
                gevallen steek oprapen; sjaal, muts of trui (BREI_ITEMS) voor de beer of voor de prinses, die het overal draagt
                (state.look.knit, breiWornSVG vanuit applyLook); aan de kapstok (prinses en beer hebben er elk een) tik je
                elk kledingstuk los uit en weer aan;
                in noor-prinses-breien
                js/rooms/kristalgrot.js: geheime grot onder het kasteel: kristallen die muziek maken, hartjeskristallen,
                schatkisten uitgraven door de aarde weg te vegen (canvas); gevonden schatten in noor-prinses-grotschatten
                js/rooms/legokamer.js: bouwen met legosteentjes (kleur kiezen, slepen of tikken; steentjes vallen op elkaar,
                oppakken en eraf slepen kan ook); het bouwwerk staat in noor-prinses-lego en in het klein op de tafel
                js/rooms/treinkamer.js: trek met je vinger een lijn en er ligt spoor; loslaten = het spoor maakt zichzelf rond en de trein
                rijdt (expres heel eenvoudig, voor een vierjarige: elke krabbel wordt een goed rondje, over jezelf heen = brug);
                daarop station (dieren stappen in en uit), tunnel, overweg, regenboogpoort en turbo (TN_THINGS). Het rekenwerk
                (tnClose: van lijn naar rondje, en de trein) staat zonder scherm in js/rooms/treinkamer-spoor.js; in noor-prinses-trein
                js/rooms/basketbal.js: basketbal (omhoog vegen of tikken, de worp wordt flink bijgestuurd; elke 5 keer raak
                verhuist de basket); het totaal staat in noor-prinses-basket en op het scorebord in de kamer
                js/rooms/schuifkamer.js: schuifpuzzel zoals de GiiKER Super Slide: schuif het grote prinsessenblok naar de uitgang;
                SL_LEVELS (31 levels, van 1 zet tot de klassieke Huarong Dao), 💡 = slSolve (kortste oplossing);
                voortgang en sterren in noor-prinses-schuif
                js/rooms/doolhof.js: teken met je vinger een lijn door het heggendoolhof van de prinses naar haar eenhoorn; daarna
                loopt ze de lijn na en springt op zijn rug. Elk doolhof is nieuw (mzMake), zeven maten (MZ_SIZES; hard = lange
                doodlopende paden, night = donker met een lichtje), 💡 doet het volgende stukje voor; aantal en maat in noor-prinses-doolhof
                js/rooms/knikkerbaan.js: teken met je vinger de banen waar de knikker overheen rolt naar het mandje van de eenhoorn;
                24 levels met drie sterren, en 🎨 vrij bouwen. Het rekenwerk en de levels (KB_LEVELS, elk met een oplossing voor 💡)
                staan zonder scherm in js/rooms/knikkerbaan-baan.js: kbRide(level, lijnen) rekent een hele rit na;
                aantal, sterren en het vrije bouwwerk in noor-prinses-knikkerbaan
                js/rooms/rustkamer.js: uitrusten: tik op de bank of de stoel en de prinses gaat zitten (.seated in core.css, ook op
                de troon), valt in slaap (.dozing) en blijft zitten tot je ergens anders tikt
                js/rooms/troetelberen.js: in elke andere kamer gluurt een troetelbeer achter een ding vandaan (hideCareBears,
                plek vanzelf gekozen, anders BEAR_SPOTS); gevonden beren staan op de planken hier en in noor-prinses-troetelberen;
                alle beren thuis? de 🙈-knop verstopt ze weer
                js/rooms/halloween.js: pompoenen uitsnijden (ogen, neus en mond kiezen, kaarsje aan), snoepschaal, vliegende
                heksenbezem, spinnetje; de laatste 3 pompoenen staan op het trapje en in noor-prinses-pompoenen
                js/rooms/knopjeskamer.js: paneel vol knopjes; na een paar keer drukken (of met de rode knop) gaat het alarm
                en is de prinses de brandweer: brand blussen met de slang of een poesje met de ladder uit de boom halen
                (om en om); het aantal reddingen staat in noor-prinses-brandweer
                js/rooms/kerst.js: kerstboom versieren (kies een bal/strik/snoepje en tik op de boom; piek, slinger, lampjes),
                dan 🌙 slapen: de Kerstman vliegt langs met zijn slee en legt 3 cadeautjes onder de boom (tik 3x = uitpakken);
                de boom en de cadeautjes staan zo in de kamer en in noor-prinses-kerstboom; is de kamer donker, dan branden
                de lampjes (#krRoomGlow boven de nachtlaag); verder sneeuwraam, kerstkoekjes en een sneeuwbol.
                Kerst, Sinterklaas en Halloween staan samen op de verdieping Feestdagen
                js/rooms/sinterklaas.js: schoen zetten bij de open haard (wortel/hooi/appel/tekening erin, liedje zingen, slapen;
                's nachts loopt het paard over het dak en valt er een cadeautje door de schoorsteen; 's ochtends uitpakken,
                de eerste keer altijd een chocoladeletter N); pepernoten strooien, stoomboot in het raam; aantal en de laatste
                cadeautjes (op de schoorsteenmantel) in noor-prinses-sinterklaas
                js/rooms/spiegelkamer.js: de kaptafel opent de beautysalon: crème of een groen maskertje smeren, komkommers op de ogen,
                afvegen met het sponsje; make-up (lippenstift, oogschaduw, wimpers, blush) blijft op de prinses
                (state.look.lips/shadow/blush/lash, MAKEUP en applyMakeup in js/core.js)
                js/rooms/dokterskamer.js: dokter spelen: een knuffeldier vertelt wat er is, eerst kijken (thermometer, stethoscoop,
                lampje, schoonmaken), dan beter maken (drankje, druppels, thee, pleister); aantal in noor-prinses-dokter
js/parents.js   Mama en Papa (koningin en koning): lopen rond, nemen de lift, zingen bij het bed
js/voerbakjes.js  kattenbak en hondenbak in de kasteelhal + de hond (in zijn mand); bakje aantikken = brokjes erin,
                poes of hond komt eraan rennen en eet het leeg (pet.goalX/walkAnimal, updateDog in de main loop)
js/grandparents.js  Opa en Oma: sjokken rustig door het kasteel (vaak een andere verdieping, dus af en toe tegenkomen);
                aantikken = knuffel, snoepje van Oma of muntje van Opa (gebruikt .parent-css en parentPlace/parentBubble)
js/lights.js    dag en nacht (vanzelf, of met de ☀️/🌙-knop; slapen = nacht) en een lamp in elke kasteelkamer
                (tik erop of de 💡-lichtknop); lampX in defineRoom kiest de plek van de lamp
                addCurtainWindow(key, x, y, w, h): raam met gordijnen (slaapkamer, grote slaapkamer); dicht = donker in die kamer
js/map.js       toverlift + kaart
js/stickers.js  stickerboek
js/main.js      alles opbouwen en starten

css/tokens.css  lagen (--z-hud, --z-overlay, --z-modal, ...) en de hoofdkleuren (--pink-400, --amber-200, ...)
css/core.css    basis (kamers, prinses, knoppen, toast, toverstaf)
css/overlay.css gedeelde overlay-onderdelen (titel, sluitknop, tool-/bd-knoppen)
css/rooms/*.css stijl per kamer (kamer-klasse: .room.rm-<key>)
```

## Verdiepingen

Het kasteel heeft zeven verdiepingen (`WINGS` in `js/world.js`), elk een eigen wereld met een toverlift
in de eerste kamer (laat daar x 0-200 vrij). Houd een verdieping op hooguit 12 kamers, anders worden de
vakjes op de kaart te klein; komt er meer bij, verdeel dan opnieuw of maak een verdieping erbij.
De bovenste verdieping (het Torentje) krijgt op de kaart een puntdak.
De kaart tekent het kasteel als doorsnede: toren boven, beneden onder, buiten en zee eronder.

## Dorp

Een eigen wereld (`VILLAGE` in `js/world.js`, scene `dorp`). De koets op het kasteelplein rijdt erheen
(`addKoets` / `rideCarriage` in `js/village.js`); op het dorpsplein staat de koets terug.
De dorpskamers gebruiken ook `defineRoom`, dus `roomX`, `inRoom` en stickers werken er hetzelfde.

## Dierentuin

Een eigen wereld (`ZOO` in `js/world.js`, scene `dierentuin`). De dierentuinbus staat op het strand aan het eind
van het dorp (`scene.rides.dierentuin`) en bij de ingang (`scene.koets`, terug naar het dorp). `rideCarriage`
zet je neer bij het voertuig in de nieuwe wereld dat terug gaat naar waar je vandaan kwam (`scene.rides[van]`, anders `scene.koets`).

## Wolken

Nog een eigen wereld (`SKY` in `js/world.js`, scene `wolken`). Boven de eenhoornweide hangt een gouden wolk
(`buildCloudPortal`, `PORTAL_X` in `js/sky.js`); vlieg er met de eenhoorn tegenaan om naar boven te gaan.
Terug via de regenboogglijbaan op de wolkenpoort. Op de kaart zweven de wolken boven het kasteel.

## Ruimte

Een eigen wereld (`SPACE` in `js/world.js`, scene `ruimte`). De raket staat op de raketwolk (laatste wolkenplek,
`scene.rides.ruimte`) en op de maan (`scene.koets`, terug naar de wolken). In de ruimte zweeft de prinses net als onder
water (`floatyScene()` in `js/engine.js`) en draagt ze een astronautenhelm (klasse `astronaut`).

## Stickerboek

Elke kamer heeft een sticker (het kamer-icoon). Je verdient hem door een hoofdactiviteit te doen
(een object met een `.tap-hint` 👇) of door 3 verschillende objecten in die kamer aan te tikken
(minder als de kamer minder objecten heeft). Dat gaat automatisch via `addObj`; deur en lift tellen niet mee.
Een vol boek ruil je in voor een trofee (`tradeStickers` in `js/rooms/trofeekamer.js`, opgeslagen in
`noor-prinses-trofeeen`); daarna begint het boek weer leeg.
Voor dingen die niet via `addObj` gaan: `earnSticker('<key>', node)`. Opgeslagen in `localStorage`
(`noor-prinses-stickers`).

## Een kamer toevoegen

1. `js/rooms/<key>.js` met `defineRoom({ key, name, icon, say, build(x) { ... } })`.
   Gebruik in `build` altijd `x + ...` voor posities; elders `roomX('<key>')`, `inRoom('<key>')` en `sceneOf('<key>')`.
   Optioneel: `onEnter()` / `onLeave()` (binnenlopen en weggaan) en `tick(dt, now)` (elke frame zolang de wereld
   van de kamer actief is), bijv. muziek in de balzaal of de spiegel die meebeweegt.
2. Eventueel `css/rooms/<key>.css` met `.room.rm-<key> .wall` / `.floor`.
3. Voeg de key toe aan een verdieping in `WINGS` en de `<script>`/`<link>` aan `prinses.html`.
4. Zet de nieuwe bestanden in `PRECACHE_URLS` in `sw.js`.
5. Heeft de kamer een overlay? Zet direct onder de vlag `registerOverlay(() => xxxOpen, closeXxx);`
   (dan weet `overlayOpen()` ervan en sluit Escape hem).
6. Draai `npm test` (bestandscontrole, lint en de smoketest die elke kamer en activiteit afloopt).

Alle scripts zijn gewone (klassieke) scripts die dezelfde globale scope delen. Een bestand mag bij het laden
nog geen functies uit latere bestanden aanroepen; dat gebeurt pas in `main.js`.
