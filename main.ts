H=e=>{throw e}
V=k=>{if((v=X[k])==V)throw'#CIRC!';if(v?.call){X[k]=V;try{v=v()}catch(e){v=[e.at?e:'#NAME?']}X[k]=v}return v}
Q=v=>v?.map?H(v[0]):v
R=(s,o={},[a,b]=s.split`:`)=>b?Object.keys(X).map(k=>(c=k[0])>=a[0]&c<=b[0]&(r=+k.slice(1))>=a.slice(1)&r<=b.slice(1)&&(o[r]||=[]).push(V(k)))&&Object.values(o):Q(V(a))
N=v=>v?.trim?isNaN(x=v.replace('%',''))?H('#VALUE!'):x/(v==x||100):+v
S=v=>v===+v?''+ +v.toPrecision(15):v?.trim?v:([v]+'').toUpperCase()
w=v=>v?.trim?v.toLowerCase():v??0
Z=(o,x,y)=>o=='&'?S(x)+S(y):o>'/'&o<'^'?(p=typeof(x=w(x)),q=typeof(y=w(y)),o.includes('=><'.at(p==q?x>y||-(x<y):p>q||-1))):(x=N(x),y=N(y),isFinite(r=o<'^'?eval('x'+o+'y'):x||y?x**y:NaN)?r:H(o=='/'?'#DIV/0!':'#NUM!'))
A=a=>a.flatMap(x=>x?.map?x.flat().filter(v=>Q(v)===+v):N(x))
W=(v,l,m,k=m?l.findLastIndex(x=>x<=v):l.indexOf(v))=>k<0?H('#N/A'):k
SUM=(...a)=>eval(A(a).join`+`)
AVERAGE=(...a)=>SUM(...a)/A(a).length
;[MIN,MAX]=[Math.min,Math.max].map(f=>(...a)=>f(...A(a)))
COUNT=(...a)=>a.flatMap(x=>x?.map?x.flat().filter(v=>v===+v):isNaN(x)?[]:x).length
VLOOKUP=(v,T,c,m=1)=>Q(T[W(v,T.map(r=>r[0]),m)][c-1]??H('#REF!'))
INDEX=(T,r,c=1)=>Q(T[r-1]?.[c-1]??H(r<1?'#VALUE!':'#REF!'))
MATCH=(v,T,m=1)=>W(v,T.flat(),m)+1
CONCAT=(...a)=>a.flat(2).map(v=>S(Q(v))).join``
LEFT=(s,n=1)=>S(s).slice(0,n)
RIGHT=(s,n=1)=>S(s).slice(-n)
LEN=s=>S(s).length
DATE=(y,m,d)=>y<1900?H('#NUM!'):Date.UTC(y,m-1,d)/864e5+25569
;[YEAR,MONTH,DAY]=[0,1,2].map(i=>v=>+new Date((v-25569)*864e5).toJSON().split(/\D/)[i])
E=(p,a=U(),q='<>=<=&  +-  */  ^'.indexOf(o=t[i])>>2)=>q<p?a:E(p,`Z('${o}',${a},${++i&&E(q+1)})`)
G=(a=E(0))=>[a,...t[i++]==','?G():[]]
U=(a=t[i++],b)=>a=='-'?`-N(${U()})`:/\(/.test(a)?(b=G(),a=='IF('?`((x=${b[0]})!='FALSE'&&x?${b[1]}:${b[2]})`:a+b+')'):a>':'?`R("${a}")`:a
f=require('fs');for(d of f.readdirSync(I='/input/')){X={TRUE:!0,FALSE:!1};F=[];for([,k,s]of(f.readFileSync(I+d+'/workbook.txt')+'').matchAll(/(.+)	(.+)/g))X[k]=s[0]=='='?(F.push(k),t=s.replace(/\$|%(?!")/g,m=>m<'%'?'':'/100').match(/".*?"|[\w.:]*\(|[\w.:]+|[<>=]+|./g),i=1,eval('_=>'+E(0))):X[s]??(isNaN(s)?s.replace("'",''):+s);f.mkdirSync(o='/output/'+d);f.writeFileSync(o+'/values.txt',F.map(k=>k+`	${(v=V(k)).trim?`"${v}"`:(v+'').toUpperCase()}
`).join``)}
