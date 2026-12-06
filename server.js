// Matematik Yardımcısı: sunucu (Node 18+, bağımlılık yok)
const http=require('http'),fs=require('fs'),path=require('path');
const KEY=process.env.ANTHROPIC_API_KEY,MODEL=process.env.MODEL||'claude-sonnet-5-5',PORT=process.env.PORT||3000;
const LIMIT=+process.env.RATE_LIMIT||20,DAILY=+process.env.DAILY_MAX||2000;
const NAME={tk:'Turkmen (Latin script)',ru:'Russian',tr:'Turkish'};
const SC={
1:'counting and numbers to 100, add/subtract within 20, comparing, simple shapes (circle, triangle, square, rectangle), cm/dm, one-step word problems',
2:'numbers to 100, add/subtract within 100, multiplication table basics, time, perimeter of polygons, segments, simple word problems',
3:'numbers to 1000, multiplication and division, order of operations with brackets, simple equations with unknown x, perimeter and area of rectangle/square, simple fractions, word problems',
4:'multi-digit numbers up to millions, written operations, fractions, units of length/mass/time/speed, area and volume basics, equations, word problems',
5:'natural numbers, ordinary fractions and decimals, percent basics, simple equations, angles, triangles, rectangle area, cuboid volume',
6:'divisibility, GCD/LCM, ratio and proportion, percent, negative numbers, coordinate plane, linear equations, circle and circumference',
7:'algebraic expressions, linear equations and functions, polynomials, abbreviated multiplication formulas, systems of linear equations; geometry: lines, angles, triangles, congruence, parallel lines',
8:'square roots, quadratic equations, inequalities, rational expressions; geometry: quadrilaterals, area, Pythagorean theorem, similarity basics',
9:'functions, quadratic function, systems of equations, arithmetic and geometric sequences, probability basics; geometry: similarity, circle, trigonometry in triangles, vectors',
10:'powers and roots, trigonometric functions and equations, exponential and logarithmic basics; geometry: lines and planes in space, prisms, pyramids',
11:'derivatives, integrals, exponential and logarithmic functions and equations; geometry: cylinder, cone, sphere, volumes and surface areas',
12:'review and advanced algebra and calculus (limits, applications of derivatives, integrals), combinatorics and probability, solid geometry'};

function buildPrompt(g,lang,q){
return `You are a patient math teacher in Turkmenistan's school system (Ministry of Education curriculum). The student is in grade ${g}.
Approximate scope for this grade: ${SC[g]}.
Rules:
- If an image is attached, read it carefully (OCR) and extract the math problem; any typed text is extra context.
- Solve only with methods a grade-${g} student already knows. Explain step by step in simple words.
- If the problem clearly belongs to another grade (too advanced or too basic), or is not math, set "ok":false, put a short polite explanation in "answer", the best-fitting grade number in "grade", the problem text in "text", and do not solve it.
- Write every human-readable field in ${NAME[lang]}. Use plain Unicode math (², √, ×, ÷, ≤, π), never LaTeX or markdown.
- For geometry, or any problem a drawing helps, put one complete SVG figure in "svg": viewBox='0 0 320 240', a white background rect, strokes #1b3a2d width 2, soft fill #dcebe3, labels (vertices, lengths, angles, given values) as <text> font-size 14 fill #1b3a2d, realistic proportions, single quotes for all SVG attributes, no scripts, no external images. Otherwise "svg" is "".
- Check the arithmetic twice before answering.
Return ONLY JSON: {"ok":true,"text":"the problem as you read it","steps":["step 1","step 2"],"answer":"final answer","svg":"","grade":${g}}
Student text: ${q||'(none, see image)'}`}

const hits=new Map();let day='',cnt=0;
function limited(ip){
const n=Date.now(),a=(hits.get(ip)||[]).filter(x=>n-x<6e5);a.push(n);hits.set(ip,a);
const d=new Date().toDateString();if(d!==day){day=d;cnt=0}
return a.length>LIMIT||++cnt>DAILY}
setInterval(()=>{const n=Date.now();for(const[k,a]of hits)if(!a.some(x=>n-x<6e5))hits.delete(k)},6e5).unref();
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))};
const body=(req,max)=>new Promise((ok,no)=>{let b='',n=0,big=false;req.setEncoding('utf8');
req.on('data',c=>{n+=c.length;if(n>max)big=true;else b+=c});
req.on('end',()=>big?no({code:413}):ok(b));req.on('error',()=>no({code:400}))});
const CSP="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'";
http.createServer(async(req,res)=>{
try{
const u=req.url.split('?')[0];
if(req.method==='GET'&&u==='/health')return send(res,200,{ok:true});
if(req.method==='GET'&&u==='/'){
res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':CSP,'X-Content-Type-Options':'nosniff'});
return res.end(fs.readFileSync(path.join(__dirname,'index.html')))}
if(req.method==='POST'&&u==='/api/solve'){
if(!KEY)return send(res,503,{error:'no_key'});
const ip=(process.env.TRUST_PROXY&&String(req.headers['x-forwarded-for']||'').split(',')[0].trim())||req.socket.remoteAddress;
if(limited(ip))return send(res,429,{error:'rate'});
let d;try{d=JSON.parse(await body(req,6e6))}catch(e){return send(res,e.code||400,{error:'bad_request'})}
const g=+d.grade,lang=NAME[d.lang]?d.lang:'tr',text=String(d.text||'').slice(0,2000);
if(!(g>=1&&g<=12)||(!text&&!d.image))return send(res,400,{error:'bad_request'});
const content=[];
if(d.image){
if(typeof d.image!=='string'||d.image.length>5e6||!/^[A-Za-z0-9+/=]+$/.test(d.image))return send(res,422,{error:'image'});
content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:d.image}})}
content.push({type:'text',text:buildPrompt(g,lang,text)});
let r;
try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:AbortSignal.timeout(120000),
headers:{'x-api-key':KEY,'anthropic-version':'2023-06-01','content-type':'application/json'},
body:JSON.stringify({model:MODEL,max_tokens:6000,messages:[{role:'user',content}]})})}
catch(e){console.error('fetch',e.message);return send(res,502,{error:'upstream'})}
if(!r.ok){console.error('API',r.status,(await r.text()).slice(0,300));return send(res,502,{error:'upstream'})}
const j=await r.json(),txt=(j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');
let out;try{out=JSON.parse(txt.slice(txt.indexOf('{'),txt.lastIndexOf('}')+1))}catch(e){return send(res,502,{error:'bad_json'})}
return send(res,200,out)}
send(res,404,{error:'not_found'})
}catch(e){console.error(e);send(res,500,{error:'server'})}
}).listen(PORT,()=>console.log('http://localhost:'+PORT));
