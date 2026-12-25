

const SUPABASE_URL =
    'https://pmqtnzfigsblqanbxvxm.supabase.co';

const SUPABASE_KEY =
    'sb_publishable_2KTkesbTZjfFjcBbcsjKfA_geoG6u70';

// Sicherheitssperre der Entwicklungsumgebung
if (SUPABASE_URL !==
    'https://pmqtnzfigsblqanbxvxm.supabase.co') {

    document.getElementById('msg').textContent =
        'SICHERHEITSSPERRE: Falsche Datenbankverbindung!';

    document.getElementById('login').hidden = true;

    throw new Error(
        'Entwicklungs-App darf nur die Testdatenbank verwenden.'
    );
}

const db = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


const $=id=>document.getElementById(id), keys=['tagesproduktion','gesamtproduktion','gesamtbetriebsstunden','schlammpressungen_total'], labels=['Tagesdurchsatz [t]','Gesamtdurchsatz [t]','Gesamtbetriebsstunden','Schlammpressungen Total'], headers=['Datum',...labels,'Visum'];let admin=false,records=[],editing=null,review=false,active=null;
const localDate=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'}), fmt=n=>Number(n).toLocaleString('de-CH',{maximumFractionDigits:3}), datefmt=d=>d.split('-').reverse().join('.');
function error(e){$('msg').textContent=e?.message||String(e)}
keys.forEach((k,i)=>{let l=document.createElement('label');l.textContent=labels[i];let x=document.createElement('input');x.id=k;x.inputMode=i===3?'numeric':'decimal';x.required=true;x.pattern=i===3?'[0-9]+':'[0-9]+([.,][0-9]{1,3})?';x.addEventListener('focus',()=>active=x);l.append(x);$('fields').append(l)});['GL','JO','OW','FS','HM','UM','MM','TH'].forEach(v=>$('visum').add(new Option(v,v)));
async function load(){records=[];for(let offset=0;;offset+=500){let {data,error:e}=await db.from('tagesrapporte').select('*').order('datum').range(offset,offset+499);if(e)throw e;records.push(...data);if(data.length<500)break} $('head').replaceChildren();let h=$('head').insertRow();[...headers,...(admin?['Admin']:[])].forEach(v=>{let t=document.createElement('th');t.textContent=v;h.append(t)});$('rows').replaceChildren();records.forEach(r=>{let tr=$('rows').insertRow();[datefmt(r.datum),...keys.map(k=>fmt(r[k])),r.visum].forEach(v=>tr.insertCell().textContent=v);if(admin){let b=document.createElement('button');b.textContent='Ändern';b.onclick=()=>openEntry(r);let cell=tr.insertCell();cell.append(b);let del=document.createElement('button');del.textContent='Löschen';del.style.background='#a32b21';del.style.marginLeft='8px';del.onclick=()=>deleteRapport(r,del);cell.append(del)}})}
let pendingDelete=null, deleting=false;
function deleteRapport(r,button){
 if(!admin||deleting||$('deletedialog').open)return;
 pendingDelete=r;
 $('deletequestion').textContent='Möchtest du den Tagesrapport vom '+datefmt(r.datum)+' wirklich endgültig löschen?';
 $('deletedetails').replaceChildren();
 [['Datum',datefmt(r.datum)],...keys.map((k,i)=>[labels[i],fmt(r[k])+(i<2?' t':'')]),['Visum',r.visum]].forEach(([label,value])=>{
  const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;$('deletedetails').append(dt,dd);
 });
 $('deletemsg').textContent='';$('deleteconfirm').disabled=false;$('deletecancel').disabled=false;$('deletedialog').showModal();
}
$('deletecancel').onclick=()=>{if(!deleting)$('deletedialog').close()};
$('deletedialog').addEventListener('cancel',e=>{if(deleting)e.preventDefault()});
$('deletedialog').addEventListener('close',()=>{pendingDelete=null});
$('deleteconfirm').onclick=async()=>{
 if(!admin||!pendingDelete||deleting)return;
 const r=pendingDelete;deleting=true;$('deleteconfirm').disabled=true;$('deletecancel').disabled=true;$('deletemsg').textContent='';
 try{
  
const {data,error:e} = await db.rpc(
    'rapport_sicher_loeschen',
    {
        p_id: r.id,
        p_version: r.version
    }
);

  if(e)throw e;if(!data)throw Error('Rapport wurde nicht gelöscht.');
  $('deletedialog').close();$('msg').textContent='';
  try{await load()}catch(e){error('Rapport gelöscht. Übersicht konnte nicht aktualisiert werden: '+e.message)}
 }catch(e){$('deletemsg').textContent=e.message||String(e)}finally{deleting=false;$('deleteconfirm').disabled=false;$('deletecancel').disabled=false}
};
async function refresh(){try{let {data:{session}}=await db.auth.getSession();let logged=!!session;admin=false;if(logged){let {data,error:e}=await db.rpc('ist_admin');if(e)throw e;admin=!!data;await load()}else{$('rows').replaceChildren();records=[]}$('login').hidden=logged;$('overview').hidden=!logged;$('add').hidden=!logged;$('logout').hidden=!logged;$('export').hidden=!admin;$('msg').textContent=''}catch(e){error(e)}}
function loginMode(){let isAdmin=$('loginrole').value==='admin';$('emailrow').hidden=!isAdmin;$('email').disabled=!isAdmin;$('email').required=isAdmin;$('password').value=''}$('loginrole').onchange=loginMode;loginMode();
$('loginform').onsubmit=async e=>{e.preventDefault();let {error:err}=await db.auth.signInWithPassword({email:$('loginrole').value==='admin'?$('email').value.trim():'guido.leuenberger@muellerstetten.ch',password:$('password').value});$('password').value='';if(err)error(err);else await refresh()};$('logout').onclick=async()=>{await db.auth.signOut();await refresh()};

// Aktuelle Vergleichsrapporte aus Supabase abrufen

async function aktuelleVergleichsrapporte(datum) {
    const basis = () => {
        let q = db.from('tagesrapporte').select('*');

        if (editing !== null) {
            q = q.neq('id', editing);
        }

        return q;
    };

    const [vorher, gleich, nachher] = await Promise.all([
        basis()
            .lt('datum', datum)
            .order('datum', {ascending: false})
            .limit(1),

        basis()
            .eq('datum', datum)
            .limit(1),

        basis()
            .gt('datum', datum)
            .order('datum', {ascending: true})
            .limit(1)
    ]);

    for (const antwort of [vorher, gleich, nachher]) {
        if (antwort.error) {
            throw new Error(
                'Aktuelle Rapportdaten konnten nicht ' +
                'geladen werden: ' + antwort.error.message
            );
        }
    }

    return [
        ...vorher.data,
        ...gleich.data,
        ...nachher.data
    ];
}

// Ende Abruf der Vergleichsrapporte

// Beginn Plausibilitätskontrollen

const DURCHSATZ_TOLERANZ = 10;

function plausibilitaetPruefen(r, vergleichsrapporte) {
    const fehler = [];
    const warnungen = [];

    if (r.datum > localDate()) {
        fehler.push(
            'Das Rapportdatum darf nicht in der Zukunft liegen.'
        );
    }

    const andere = vergleichsrapporte
        .filter(x => x.id !== editing)
        .sort((a, b) => a.datum.localeCompare(b.datum));

    const vorher = andere
        .filter(x => x.datum < r.datum)
        .at(-1);

    const nachher = andere
        .find(x => x.datum > r.datum);

    const tageZwischen = (a, b) =>
        Math.round(
            (Date.parse(b + 'T00:00:00Z') -
             Date.parse(a + 'T00:00:00Z')) / 86400000
        );

    function vergleich(a, b) {
        const zeitraum = tageZwischen(a.datum, b.datum);
        const bezug =
            datefmt(a.datum) + ' bis ' + datefmt(b.datum);

        const zaehler = [
            ['gesamtproduktion', 'Gesamtdurchsatz', ' t'],
            ['gesamtbetriebsstunden', 'Gesamtbetriebsstunden', ' h'],
            ['schlammpressungen_total', 'Schlammpressungen Total', '']
        ];

        for (const [feld, name, einheit] of zaehler) {
            const differenz =
                Number(b[feld]) - Number(a[feld]);

            if (differenz < 0) {
                warnungen.push(
                    name + ': Rückgang um ' +
                    fmt(Math.abs(differenz)) + einheit +
                    ' (' + bezug + ').'
                );
            }
        }

        const stunden =
            Number(b.gesamtbetriebsstunden) -
            Number(a.gesamtbetriebsstunden);

        if (zeitraum > 0 && stunden > 24 * zeitraum) {
            warnungen.push(
                'Betriebsstunden: Zunahme um ' +
                fmt(stunden) + ' h in ' +
                zeitraum + ' Tag(en). ' +
                'Maximal erwartet: ' +
                (24 * zeitraum) + ' h.'
            );
        }

        if (zeitraum === 1) {
            const erwartet =
                Number(a.gesamtproduktion) +
                Number(b.tagesproduktion);

            const differenz = Math.round(
                (Number(b.gesamtproduktion) - erwartet) * 1000
            ) / 1000;

            if (Math.abs(differenz) > DURCHSATZ_TOLERANZ) {
                warnungen.push(
                    'Durchsatzdifferenz: ' +
                    (differenz > 0 ? '+' : '') +
                    fmt(differenz) + ' t' +
                    ' (' + bezug + '). ' +
                    'Toleranz: ±' +
                    DURCHSATZ_TOLERANZ + ' t.'
                );
            }
        }
    }

    if (vorher) {
        vergleich(vorher, r);
    }

    if (nachher) {
        vergleich(r, nachher);
    }

    return { fehler, warnungen };
}

// Ende Plausibilitätskontrollen
function setReview(v){review=v;$('review').hidden=!v;$('back').hidden=!v;$('next').textContent=v?'Definitiv speichern':'Weiter zur Kontrolle';$('confirm').checked=false;['datum',...keys,'visum'].forEach(k=>$(k).disabled=v)}

function openEntry(r) {
    if (speichervorgangAktiv) return;

    vergleichsstand = null;
    editing = r?.id ?? null;

    $('entrytitle').textContent =
        r ? 'Admin – Rapport ändern' : 'Neue Aufnahme';

    $('datum').value = r?.datum || localDate();

    keys.forEach(k => {
        $(k).value = r?.[k] ?? '';
    });

    $('visum').value = r?.visum || '';
    $('entrymsg').textContent = '';

    setReview(false);
    $('entry').showModal();
}


$('add').onclick = () => openEntry();

$('cancel').onclick = () => {
    if (!speichervorgangAktiv) {
        $('entry').close();
    }
};

$('back').onclick = () => {
    if (speichervorgangAktiv) return;

    vergleichsstand = null;
    $('entrymsg').textContent = '';

    setReview(false);
};


let vergleichsstand = null;
let speichervorgangAktiv = false;

$('entry').addEventListener('cancel', e => {
    if (speichervorgangAktiv) {
        e.preventDefault();
    }
});

$('entryform').onsubmit = async e => {
    e.preventDefault();

    if (speichervorgangAktiv) return;

    const r = {
        datum: $('datum').value,
        visum: $('visum').value
    };

    keys.forEach(k => {
        r[k] = Number($(k).value.replace(',', '.'));
    });

    if (review && !$('confirm').checked) {
        $('entrymsg').textContent =
            'Bitte Kontrolle bestätigen.';
        return;
    }

    speichervorgangAktiv = true;
    $('next').disabled = true;
    $('back').disabled = true;
    $('cancel').disabled = true;
 
 $('confirm').disabled = true;


    const warReview = review;
    ['datum', ...keys, 'visum'].forEach(k => {
        $(k).disabled = true;
    });

    try {
        const vergleichsrapporte =
            await aktuelleVergleichsrapporte(r.datum);

        if (!$('entry').open) return;

        if (vergleichsrapporte.some(x =>
            x.datum === r.datum && x.id !== editing
        )) {
            setReview(false);
            $('entrymsg').textContent =
                'Für dieses Datum besteht bereits ein Rapport.';
            return;
        }

        const pruefung =
            plausibilitaetPruefen(r, vergleichsrapporte);

        if (pruefung.fehler.length > 0) {
            setReview(false);
            $('entrymsg').textContent =
                pruefung.fehler.join('\n');
            return;
        }

        const neuerVergleichsstand = JSON.stringify({
            eingabe: r,
            editing: editing,
            rapporte: vergleichsrapporte.map(x => [
                x.id,
                x.datum,
                ...keys.map(k => Number(x[k]))
            ]),
            warnungen: pruefung.warnungen
        });

        const warntext = pruefung.warnungen.length
            ? 'ACHTUNG – Plausibilitätskontrolle\n\n' +
              pruefung.warnungen.join('\n\n') +
              '\n\nBitte Angaben kontrollieren. ' +
              'Bei korrekten Werten darf der Rapport ' +
              'trotzdem bestätigt werden.'
            : '';

        if (!warReview ||
            vergleichsstand !== neuerVergleichsstand) {

            vergleichsstand = neuerVergleichsstand;

            $('summary').textContent = [
                datefmt(r.datum),
                ...keys.map((k, i) =>
                    labels[i] + ': ' + fmt(r[k])
                ),
                r.visum
            ].join(' · ');

            setReview(true);

            $('entrymsg').textContent =
                (warReview
                    ? 'Die Vergleichsdaten haben sich geändert. ' +
                      'Bitte erneut kontrollieren und bestätigen.\n\n'
                    : '') + warntext;

            return;
        }

        const q = editing === null
            ? db.from('tagesrapporte')
                .insert({...r, bestaetigt: true})
            : db.from('tagesrapporte')
                .update(r)
                .eq('id', editing)
                .select('id')
                .single();

        const {error: speicherfehler} = await q;

        if (speicherfehler) throw speicherfehler;

        vergleichsstand = null;
        $('entry').close();

        try {
            await load();
        } catch (ladefehler) {
            error(
                'Rapport gespeichert. Übersicht konnte ' +
                'nicht aktualisiert werden: ' +
                ladefehler.message
            );
        }

    
} catch (e) {
    vergleichsstand = null;
    setReview(false);

    $('entrymsg').textContent =
        'Vorgang fehlgeschlagen: ' +
        (e.message || String(e)) +
        '\n\nBitte Angaben erneut kontrollieren.';


    } finally {
        speichervorgangAktiv = false;
        $('next').disabled = false;
        $('back').disabled = false;
        $('cancel').disabled = false;

$('confirm').disabled = false;

        ['datum', ...keys, 'visum'].forEach(k => {
            $(k).disabled = review;
        });
    }
};

$('export').onclick=()=>{let d=localDate();$('from').value=d.slice(0,7)+'-01';$('to').value=d;$('exportmsg').textContent='';$('exports').showModal()};$('closeexport').onclick=()=>$('exports').close();function selection(){if(!admin)throw Error('Nur Admin');let a=$('from').value,b=$('to').value;if(!a||!b||a>b)throw Error('Ungültiger Zeitraum');let rs=records.filter(r=>r.datum>=a&&r.datum<=b);if(!rs.length)throw Error('Keine Rapporte im Zeitraum');return {rs,a,b,total:rs.reduce((s,r)=>s+Number(r.tagesproduktion),0)}}
async function exportFile(type){try{
 const {rs,a,b,total}=selection(),name='Kieswerk_'+a+'_'+b;
 const prior=records.filter(r=>r.datum<a).at(-1),last=rs.at(-1);
 const stats=[['Total Tagesdurchsatz [t]',total],['Erfasste Tage',rs.length],['Betriebsstunden im Zeitraum [h]',prior?Number(last.gesamtbetriebsstunden)-Number(prior.gesamtbetriebsstunden):'Anfangszählerstand fehlt'],['Schlammpressungen im Zeitraum',prior?Number(last.schlammpressungen_total)-Number(prior.schlammpressungen_total):'Anfangszählerstand fehlt']];
 const green='243B32', pale='F1F4F2', period=datefmt(a)+' bis '+datefmt(b), printable=n=>typeof n==='number'?fmt(n).replace(/’/g,"'"):n;
 if(type==='excel'){
  const wb=new ExcelJS.Workbook(),ws=wb.addWorksheet('Tagesrapport');
  ws.columns=[{width:34},{width:29},{width:26},{width:28},{width:29},{width:12}];
  ws.mergeCells('A1:F1');ws.getCell('A1').value='Kieswerk – Tagesrapport';ws.getCell('A1').font={bold:true,size:18,color:{argb:'FF'+green}};ws.getRow(1).height=28;
  ws.mergeCells('A2:F2');ws.getCell('A2').value=period;
  const heading=row=>{row.height=25;row.eachCell({includeEmpty:true},c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+green}};c.font={bold:true,color:{argb:'FFFFFFFF'}};c.alignment={vertical:'middle',wrapText:true}})};
  heading(ws.addRow(headers));
  const numberFormat=value=>{const n=Number(value);const decimals=(n.toFixed(3).split('.')[1]||'').replace(/0+$/,'').length;return '#,##0'+(decimals?'.'+'0'.repeat(decimals):'');};
  rs.forEach((r,i)=>{const row=ws.addRow([new Date(r.datum+'T00:00:00Z'),...keys.map(k=>Number(r[k])),r.visum]);row.getCell(1).numFmt='dd.mm.yyyy';for(let j=2;j<=5;j++){row.getCell(j).numFmt=j===5?'#,##0':numberFormat(row.getCell(j).value);row.getCell(j).alignment={horizontal:'right'}}if(i%2===0)row.eachCell(c=>c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+pale}})});
  ws.addRow([]);const h=ws.addRow(['Zusammenfassung des Zeitraums']);ws.mergeCells(h.number,1,h.number,6);heading(h);
  stats.forEach(([label,value],i)=>{const row=ws.addRow([label,null,null,null,null,value]);ws.mergeCells(row.number,1,row.number,4);row.font={bold:true};row.getCell(6).alignment={horizontal:'right'};if(typeof value==='number')row.getCell(6).numFmt=i===0?numberFormat(value)+'" t"':i===2?numberFormat(value)+'" h"':'#,##0';else{ws.mergeCells(row.number,5,row.number,6);row.getCell(5).value=value;row.getCell(5).alignment={horizontal:'right',wrapText:true};row.height=30}});
  ws.views=[{state:'frozen',ySplit:3}];ws.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0};
  const buffer=await wb.xlsx.writeBuffer(),url=URL.createObjectURL(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const link=document.createElement('a');link.href=url;link.download=name+'.xlsx';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }else{
  const doc=new jspdf.jsPDF({orientation:'landscape'});doc.setFont('helvetica','bold');doc.setFontSize(18);doc.text('Kieswerk – Tagesrapport',14,18);doc.setFont('helvetica','normal');doc.setFontSize(11);doc.text(period,14,26);
  const margin={top:14,right:14,bottom:18,left:14};
  doc.autoTable({startY:32,margin,head:[headers],body:rs.map(r=>[datefmt(r.datum),...keys.map(k=>printable(Number(r[k]))),r.visum]),headStyles:{fillColor:[36,59,50]},columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'}}});
  doc.autoTable({startY:doc.lastAutoTable.finalY+8,margin,pageBreak:'avoid',head:[[{content:'Zusammenfassung des Zeitraums',colSpan:2}]],body:stats.map(([k,v],i)=>[k,printable(v)+(typeof v==='number'?(i===0?' t':i===2?' h':''):'')]),headStyles:{fillColor:[36,59,50]},bodyStyles:{fontStyle:'bold'},columnStyles:{1:{halign:'right'}}});
  const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('Seite '+i+' von '+pages,doc.internal.pageSize.getWidth()-14,doc.internal.pageSize.getHeight()-8,{align:'right'})}doc.save(name+'.pdf');
 }
 $('exportmsg').textContent='Datei erstellt. Über Downloads per E-Mail oder WhatsApp teilen.';
}catch(e){$('exportmsg').textContent=e.message}}
$('excel').onclick=()=>exportFile('excel');$('pdf').onclick=()=>exportFile('pdf');refresh();

