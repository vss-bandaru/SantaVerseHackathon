// Test that all planned page templates render, without a browser/npm dependencies.
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
let source=read("app.js").replace(/\ninit\(\);\s*$/,"");
const root={innerHTML:""};
const context={console,localStorage:{getItem:()=>null},URLSearchParams,location:{search:"",hash:"",origin:"http://localhost:8000"},document:{querySelector:s=>s==="#root"?root:{},querySelectorAll:()=>[],addEventListener:()=>{}},window:{addEventListener:()=>{}},setInterval:()=>{},matchMedia:()=>({matches:true}),Intl,Date,Map,Set};
context.window=context;context.addEventListener=()=>{};vm.createContext(context);vm.runInContext(read("vendor/icons.js"),context);vm.runInContext(read("art.js"),context);vm.runInContext(source,context);
vm.runInContext(`
S.me={id:"a",name:"Aarav <test>",avatar:"gift",demo:true};
S.group={id:"g",name:"Test group <script>",kind:"College",currency:"INR",budget:1000,event_date:"2026-12-25T00:00:00Z",deadline:"2026-12-24T00:00:00Z",phase:"matched",round:1,organiser:true,code:"ABC",members:[{id:"a",name:"Aarav",avatar:"gift"},{id:"b",name:"Bella",avatar:"star"}],wishlist:{interests:"Reading"},recipient:{id:"b",name:"Bella",avatar:"star"},recipient_wishlist:{interests:"Books"},recipient_ai_opt_in:false,has_assignment:true,tracking:"Not started",ready:0,messages:[],activity:[],guess:null,cards:[],gallery:[],exclusions:[],previous_count:0,avoid_previous:true,reports:[]};
S.groups=[{id:"g",name:"Test group",kind:"College",budget:1000,currency:"INR",count:2,phase:"matched",role:"organiser",avatar:"gift"}];
`,context);
for(const [tab,title] of [["home","My festive exchanges"],["overview","Test group &lt;script&gt;"],["gift","Bella!"],["wishlist","My wishlist"],["ai","Ask Santa AI"],["messages","Secret notes"],["celebrate","The celebration"],["manage","Organiser controls"],["profile","My profile"]]){
 vm.runInContext(`S.tab=${JSON.stringify(tab)};render()`,context);assert.ok(root.innerHTML.includes(title),tab);assert.ok(!root.innerHTML.includes("Test group <script>"),"unsafe HTML");assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(root.innerHTML),"emoji in "+tab);
}
vm.runInContext("landing()",context);assert.ok(root.innerHTML.includes("Make gifting"));assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(root.innerHTML),"emoji in landing");
console.log("10 frontend template checks passed (DOM stub; not a browser interaction test).");
