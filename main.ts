H=e=>{throw e}
V=k=>(v=X[k])?.call?X[k]=(X[k]=_=>H('#CIRC!'),v()):v
Q=v=>v?.map?H(v[0]):v
R=(s,o={},[a,b]=s.split`:`)=>b?Object.keys(X).map(k=>(c=k[0])>=a[0]&c<=b[0]&(r=+k.slice(1))>=a.slice(1)&r<=b.slice(1)&&(o[r]||=[]).push(V(k)))&&Object.values(o):Q(V(a))
N=v=>(x=+v)==x?x:eval(v)
S=v=>v===+v?''+ +v.toPrecision(15):v?.trim?v:([Q(v)]+'').toUpperCase()
w=v=>v?.trim?v.toLowerCase():v??0
Z=(o,x,y)=>o<'*'?S(x)+S(y):o>'/'&o<'^'?(x=w(x),y=w(y),o.includes('=><'.at(!y.trim-!x.trim||x>y||-(x<y)))):(x=N(x),y=N(y),isFinite(r=o<'^'?eval('x'+o+'y'):x||y?x**y:NaN)?r:H(o=='/'?'#DIV/0!':'#NUM!'))
A=(a,c)=>a.flatMap(x=>x?.map?x.flat().filter(v=>(c?v:Q(v))===+v):c?isNaN(x)?[]:x:N(x))
;[SUM,MIN,MAX,AVERAGE]=[K=(...l)=>eval(l.join`+`),Math.min,Math.max,(...l)=>K(...l)/l.length].map(f=>(...a)=>f(...A(a)))
COUNT=(...a)=>A(a,1).length
VLOOKUP=(v,T,c,m)=>INDEX(T,MATCH(v,T,m),c)
INDEX=(T,r,c=1)=>T[r-1]?.[c-1]??H(r<1?'#VALUE!':'#REF!')
MATCH=(v,T,m=1,l=T.map(r=>r[0]))=>(m?l.findLastIndex(x=>x<=v):l.indexOf(v))+1||H('#N/A')
CONCAT=(...a)=>a.flat(2).map(S).join``
LEFT=(s,n)=>S(s).slice(0,n)
RIGHT=(s,n=1)=>S(s).slice(-n)
LEN=s=>S(s).length
DATE=(y,m,d)=>y<1900?H('#NUM!'):Date.UTC(y,m-1,d)/864e5+25569
;[YEAR,MONTH,DAY]=[0,1,2].map(i=>v=>+new Date((v-25569)*864e5).toJSON().split(/\D/)[i])
E=(p,a=U(),q='<>=<=&  +-  */  ^'.indexOf(o=t[i])>>2)=>q<p?a:E(p,`Z('${o}',${a},${++i&&E(q+1)})`)
G=(a=E(0))=>[a,...t[i++]==','?G():[]]
U=(a=t[i++],b)=>a=='-'?`-N(${U()})`:/\(/.test(a)?(b=G(),a=='IF('?`(+${b[0]}?${b[1]}:${b[2]})`:a+b+')'):a>':'?`R("${a}")`:a
f=require('fs');for(d of f.readdirSync(I='/input/')){X={TRUE:!0,FALSE:!1};F=[];for([,k,e,s]of(f.readFileSync(I+d+'/workbook.txt')+'').matchAll(/(.+)	([='])?(.+)/g))X[k]=e>"'"?(F.push(k),t=s.replace(/\$|%/g,m=>m<'%'?'':'/100').match(/".*?"|[\w.:]+\(?|[<>=]+|./g),i=0,eval(`_=>{try{return ${E(0)}}catch(e){return[e.at?e:e.message<'a'?'#NAME?':'#VALUE!']}}`)):e?s:X[s]??(+s||s);f.mkdirSync(o='/output/'+d);f.writeFileSync(o+'/values.txt',F.map(k=>k+`	${(v=V(k)).trim?`"${v}"`:v.map?v:S(v)}
`).join``)}
