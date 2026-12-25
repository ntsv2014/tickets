'use strict';
/* Verschlüsselung. Ein zufälliger Hauptschlüssel (AES-256) verschlüsselt alle Daten. Er selbst liegt
   nur mit dem Passwort verschlüsselt in tresor.json (PBKDF2-SHA-256). GitHub sieht nie Klartext.
   Aufbau jeder .enc-Datei: 12 Byte IV, dann AES-GCM-Daten; der Dateipfad ist mit gesichert (AAD),
   damit sich verschlüsselte Dateien nicht gegeneinander austauschen lassen. */
const Krypto=(()=>{
  const S=crypto.subtle, enc=new TextEncoder(), dec=new TextDecoder(), RUNDEN=600000;
  const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
  const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
  const unb64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
  const pwKey=async(pw,salt,iter)=>S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},
    await S.importKey('raw',enc.encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const AAD=enc.encode('tickets-tresor-v1');
  async function huelle(raw,pw){
    const salt=rnd(16), iv=rnd(12), k=await pwKey(pw,salt,RUNDEN);
    const ct=new Uint8Array(await S.encrypt({name:'AES-GCM',iv,additionalData:AAD},k,raw));
    return {v:1,kdf:'PBKDF2-SHA256',runden:RUNDEN,salt:b64(salt),iv:b64(iv),schluessel:b64(ct)};
  }
  async function roh(t,pw){
    const k=await pwKey(pw,unb64(t.salt),t.runden);
    try{return new Uint8Array(await S.decrypt({name:'AES-GCM',iv:unb64(t.iv),additionalData:AAD},k,unb64(t.schluessel)))}
    catch{throw new Error('Das Passwort stimmt nicht.')}
  }
  // auf dem Gerät liegt der Schlüssel nicht auslesbar (extractable: false)
  const key=raw=>S.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  return {
    b64,unb64,id:()=>[...rnd(12)].map(x=>x.toString(16).padStart(2,'0')).join(''),
    async neu(pw){const raw=rnd(32);return {tresor:await huelle(raw,pw),key:await key(raw)}},
    async oeffnen(t,pw){return key(await roh(t,pw))},
    async wechseln(t,alt,neu){return huelle(await roh(t,alt),neu)},
    async zu(k,pfad,bytes){const iv=rnd(12),ct=new Uint8Array(await S.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(pfad)},k,bytes));const o=new Uint8Array(12+ct.length);o.set(iv);o.set(ct,12);return o},
    async auf(k,pfad,b){return new Uint8Array(await S.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:enc.encode(pfad)},k,b.subarray(12)))},
    zuJson(k,pfad,o){return this.zu(k,pfad,enc.encode(JSON.stringify(o)))},
    async aufJson(k,pfad,b){return JSON.parse(dec.decode(await this.auf(k,pfad,b)))}
  };
})();
