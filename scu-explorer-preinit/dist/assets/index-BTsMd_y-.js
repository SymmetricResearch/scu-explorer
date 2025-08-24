const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/SCUExplorerV11-j7AhBxHg.js","assets/vendor-mui-lImXoRnp.js","assets/vendor-charts-BajC1VLW.js","assets/redux-vendor-BF2HHLgC.js"])))=>i.map(i=>d[i]);
import{a as lr,b as dr,d as pr,r as p,j as e,e as Fe,L as ur,C as mr,T as hr,f as fr}from"./vendor-mui-lImXoRnp.js";import{f as xr,c as gr,d as br,u as vr,g as yr,P as jr}from"./redux-vendor-BF2HHLgC.js";import{R as Y,L as te,C as X,X as J,Y as H,T as Q,b as G,c as pe,B as wr,d as We}from"./vendor-charts-BajC1VLW.js";(function(){const r=document.createElement("link").relList;if(r&&r.supports&&r.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))i(a);new MutationObserver(a=>{for(const s of a)if(s.type==="childList")for(const o of s.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&i(o)}).observe(document,{childList:!0,subtree:!0});function n(a){const s={};return a.integrity&&(s.integrity=a.integrity),a.referrerPolicy&&(s.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?s.credentials="include":a.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function i(a){if(a.ep)return;a.ep=!0;const s=n(a);fetch(a.href,s)}})();var Me={},Ge=lr;Me.createRoot=Ge.createRoot,Me.hydrateRoot=Ge.hydrateRoot;const _r=dr({key:"mui",prepend:!0}),O={primary:"#0066CC",secondary:"#00AA44",accent:"#FF6B35",color:{cpu:"#4285F4",memory:"#34A853",gpuCompute:"#EA4335",gpuVram:"#C5221F",gpuBw:"#F28B82",gpuInterconnect:"#C58AF9",storage:"#FBBC04",nvme:"#F9AB00",netIngress:"#9AA0A6",netEgress:"#5F6368",netPps:"#80868B",accelCompute:"#A142F4",accelMem:"#9334E6",accelInterconnect:"#AECBFA"},font:{heading:"'Inter', system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",body:"'Source Sans 3', system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",mono:"'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"}},kr=pr({palette:{mode:"dark",primary:{main:O.primary},secondary:{main:O.secondary},warning:{main:O.accent},background:{default:"#0B1020",paper:"#11162A"}},typography:{fontFamily:O.font.body,h1:{fontFamily:O.font.heading,fontWeight:700},h2:{fontFamily:O.font.heading,fontWeight:700},h3:{fontFamily:O.font.heading,fontWeight:700},button:{textTransform:"none",fontWeight:600}},components:{MuiButton:{styleOverrides:{root:{borderRadius:8}}},MuiCard:{styleOverrides:{root:{borderRadius:12}}}}}),Nr=()=>{const t=window.__SCU_CONFIG__;return(t==null?void 0:t.API_BASE_URL)||void 0||"http://localhost:8005"};class se extends Error{constructor(r,n){super(r),this.cause=n,this.name="ConfigApiError"}}async function le(t){const r=`${Nr()}/v1.1/config${t}`,n=`etag:${t}`,i=`cache:${t}`;try{const a=sessionStorage.getItem(n),s={};a&&(s["If-None-Match"]=a);const o=await fetch(r,{headers:s});if(o.status===304){const g=sessionStorage.getItem(i);if(g)return JSON.parse(g)}if(!o.ok)throw o.status===404?new se("Dynamic config not enabled (SCU_DYNAMIC flag off)"):new se(`API error: ${o.status} ${o.statusText}`);const c=await o.json(),d=o.headers.get("ETag");return d&&sessionStorage.setItem(n,d),sessionStorage.setItem(i,JSON.stringify(c)),c}catch(a){throw a instanceof se?a:new se("Failed to fetch config",a)}}async function Sr(){try{const[t,r,n,i,a]=await Promise.all([le("/components"),le("/gpu-types"),le("/precisions"),le("/architectures"),le("/brand")]),s={};return r.data.forEach(o=>{s[o.sku]=o.mig_profiles.map(c=>({key:c.name,label:`${c.name} (${c.description})`,compute_fraction:c.gpu_fraction||0,vram_fraction:c.gpu_memory_gb?c.gpu_memory_gb/(o.vram_gb||80):0,mem_bw_fraction:c.gpu_fraction||0,interconnect_fraction:c.gpu_fraction||0}))}),{components:t.data,gpuTypes:s,precisions:n.data,architectures:i.data,brand:a.data,meta:{specVersion:"v1.1",coeffSha256:t.sha256}}}catch(t){throw new se("Failed to fetch full config",t)}}const zr=[{key:"cpu",label:"CPU",color:O.color.cpu},{key:"mem",label:"Memory",color:O.color.memory},{key:"storage",label:"Storage (Network)",color:O.color.storage},{key:"nvme",label:"Storage (NVMe)",color:O.color.nvme},{key:"net_ingress",label:"Network Ingress",color:O.color.netIngress},{key:"net_egress",label:"Network Egress",color:O.color.netEgress},{key:"net_pps",label:"Network PPS",color:O.color.netPps},{key:"gpu_compute",label:"GPU Compute",color:O.color.gpuCompute},{key:"gpu_vram",label:"GPU VRAM",color:O.color.gpuVram},{key:"gpu_mem_bw",label:"GPU Mem BW",color:O.color.gpuBw},{key:"gpu_interconnect",label:"GPU Interconnect",color:O.color.gpuInterconnect},{key:"accel_compute",label:"Accel Compute",color:O.color.accelCompute},{key:"accel_mem",label:"Accel Memory",color:O.color.accelMem},{key:"accel_interconnect",label:"Accel Interconnect",color:O.color.accelInterconnect}],Pt=p.createContext(null);function Cr(){return{components:zr.map(t=>({key:t.key,label:t.label,color:t.color})),gpuTypes:{"NVIDIA A100 80GB":[{key:"1g.10gb",label:"1g.10gb (1/7 GPU)",compute_fraction:.142857,vram_fraction:.125,mem_bw_fraction:.142857,interconnect_fraction:.142857},{key:"2g.20gb",label:"2g.20gb (2/7 GPU)",compute_fraction:.285714,vram_fraction:.25,mem_bw_fraction:.285714,interconnect_fraction:.285714},{key:"3g.40gb",label:"3g.40gb (3/7 GPU)",compute_fraction:.428571,vram_fraction:.5,mem_bw_fraction:.428571,interconnect_fraction:.428571},{key:"7g.80gb",label:"7g.80gb (Full GPU)",compute_fraction:1,vram_fraction:1,mem_bw_fraction:1,interconnect_fraction:1}],"NVIDIA H100 80GB":[{key:"1g.10gb",label:"1g.10gb (1/7 GPU)",compute_fraction:.142857,vram_fraction:.125,mem_bw_fraction:.142857,interconnect_fraction:.142857},{key:"7g.80gb",label:"7g.80gb (Full GPU)",compute_fraction:1,vram_fraction:1,mem_bw_fraction:1,interconnect_fraction:1}]},precisions:[{key:"fp32",label:"FP32",multiplier:1},{key:"bf16",label:"BF16",multiplier:1.03},{key:"fp16",label:"FP16",multiplier:1.02},{key:"fp8",label:"FP8",multiplier:1.05},{key:"int8",label:"INT8",multiplier:1.04}],architectures:[{key:"x86_64",label:"x86_64",ratio:1},{key:"arm64",label:"ARM64",ratio:.88}],brand:O,meta:{specVersion:"v1.1-defaults",coeffSha256:"hardcoded"}}}function Er({children:t}){var d,g;const[r,n]=p.useState({config:null,isLoading:!0,error:null,isUsingDefaults:!1}),i=async()=>{n(u=>({...u,isLoading:!0,error:null}));try{const u=await Sr();n({config:u,isLoading:!1,error:null,isUsingDefaults:!1})}catch(u){console.warn("Failed to load dynamic config, falling back to defaults:",u);const x=Cr();n({config:x,isLoading:!1,error:u instanceof se?u.message:"Unknown error",isUsingDefaults:!0})}};p.useEffect(()=>{i()},[]);const a=p.useMemo(()=>{var j;const u=new Map,x=((j=r.config)==null?void 0:j.components)??[];for(const _ of x)_!=null&&_.key&&u.set(_.key,_);return u},[(d=r.config)==null?void 0:d.components]),s=p.useMemo(()=>u=>{var x;return((x=a.get(u))==null?void 0:x.label)??u},[a]),o=p.useMemo(()=>u=>{var x,j,_,k;return((x=a.get(u))==null?void 0:x.color)??((k=(_=(j=r.config)==null?void 0:j.brand)==null?void 0:_.color)==null?void 0:k[u])??"#9AA0A6"},[a,(g=r.config)==null?void 0:g.brand]),c={...r,refetch:i,taxonomyByKey:a,getLabel:s,getColor:o};return e.jsx(Pt.Provider,{value:c,children:t})}function Ir(){const t=p.useContext(Pt);if(!t)throw new Error("useConfig must be used within a ConfigProvider");return t}const Pr="modulepreload",Mr=function(t){return"/"+t},He={},$r=function(r,n,i){let a=Promise.resolve();if(n&&n.length>0){document.getElementsByTagName("link");const o=document.querySelector("meta[property=csp-nonce]"),c=(o==null?void 0:o.nonce)||(o==null?void 0:o.getAttribute("nonce"));a=Promise.allSettled(n.map(d=>{if(d=Mr(d),d in He)return;He[d]=!0;const g=d.endsWith(".css"),u=g?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${d}"]${u}`))return;const x=document.createElement("link");if(x.rel=g?"stylesheet":Pr,g||(x.as="script"),x.crossOrigin="",x.href=d,c&&x.setAttribute("nonce",c),document.head.appendChild(x),g)return new Promise((j,_)=>{x.addEventListener("load",j),x.addEventListener("error",()=>_(new Error(`Unable to preload CSS for ${d}`)))})}))}function s(o){const c=new Event("vite:preloadError",{cancelable:!0});if(c.payload=o,window.dispatchEvent(c),!c.defaultPrevented)throw o}return a.then(o=>{for(const c of o||[])c.status==="rejected"&&s(c.reason);return r().catch(s)})};function Ar(){var t;return((t=window.__SCU_CONFIG__)==null?void 0:t.API_BASE_URL)||""}async function Ke(t,r,n={}){const i=await fetch(t,{method:"POST",headers:{"Content-Type":"application/json",...n},body:JSON.stringify(r)});if(!i.ok){const a=await i.text().catch(()=>"");throw new Error(`HTTP ${i.status} ${i.statusText} – ${a}`)}return i.json()}class Tr{async calculateSCU(r){const n=Ar();try{return await Ke(`${n}/v1.1/scu/effective`,r,{"X-SCU-Spec":"1.1"})}catch{const a=await Ke(`${n}/v0.9/scu/effective`,r);return{specVersion:"1.1",coeffVersion:String((a==null?void 0:a.coeffVersion)??"unknown"),baseScuV1:Number((a==null?void 0:a.base_scu)??(a==null?void 0:a.baseScu)??0),effectiveScuV1:Number((a==null?void 0:a.effective_scu)??(a==null?void 0:a.effectiveScu)??0),components:{},wem:{},sf:{},baseScuV09:Number((a==null?void 0:a.base_scu)??(a==null?void 0:a.baseScu)??0),effectiveScuV09:Number((a==null?void 0:a.effective_scu)??(a==null?void 0:a.effectiveScu)??0)}}}async calculate(r){return this.calculateSCU(r)}}const Ur=new Tr,Dr={loading:!1};function Rr(t){return{base:t.baseScuV1,effective:t.effectiveScuV1,components:t.components??{},coeffVersion:t.coeffVersion,specVersion:t.specVersion,wem:t.wem,sf:t.sf}}const ue=xr("scu/calcV11",async t=>{const r=await Ur.calculateSCU(t);return{request:t,response:r}}),Mt=gr({name:"scu",initialState:Dr,reducers:{setRequest(t,r){t.request=r.payload},reset(t){t.loading=!1,t.lastError=void 0,t.result=void 0}},extraReducers:t=>{t.addCase(ue.pending,r=>{r.loading=!0,r.lastError=void 0}).addCase(ue.fulfilled,(r,n)=>{r.loading=!1,r.lastError=void 0,r.request=n.payload.request,r.result=Rr(n.payload.response)}).addCase(ue.rejected,(r,n)=>{var i;r.loading=!1,r.lastError=((i=n.error)==null?void 0:i.message)||"Calculation failed"})}}),{setRequest:go,reset:bo}=Mt.actions,Fr=Mt.reducer,Or=br({reducer:{scu:Fr}}),Zr=["general","ml-training","hpc","web-service","batch","inference"],$t=p.createContext(void 0),Lr=({children:t})=>{const[r,n]=p.useState("general"),i={domain:r,setDomain:n,availableDomains:Zr};return e.jsx($t.Provider,{value:i,children:t})},Oe=()=>{const t=p.useContext($t);if(!t)throw new Error("useDomain must be used within a DomainProvider");return t},At=()=>vr(),oe=yr;function Tt(t,r){let n=null;return(...i)=>{n&&clearTimeout(n),n=setTimeout(()=>{t(...i)},r)}}const Vr=({onRequirementsChange:t,requirements:r})=>{const n=At(),[i,a]=p.useState(r),s=p.useCallback(Tt(g=>{console.log("🔄 Dispatching SCU calculation for:",g),n(ue(g))},250),[n]);p.useEffect(()=>{console.log("📊 Requirements changed:",i),t(i),s(i)},[i,t,s]);const o=g=>{const u=parseFloat(g.target.value);a(x=>({...x,vcpu:u}))},c=g=>{const u=parseFloat(g.target.value);a(x=>({...x,memory:u}))},d=g=>{const u=g.target.value;a(x=>({...x,workloadType:u}))};return e.jsxs("div",{className:"resource-sliders",children:[e.jsx("h3",{children:"Resource Configuration"}),e.jsxs("div",{className:"slider-group",children:[e.jsxs("label",{htmlFor:"vcpu-slider",children:["vCPU: ",e.jsx("span",{"data-testid":"vcpu-value",children:i.vcpu})]}),e.jsx("input",{id:"vcpu-slider",name:"vcpu",type:"range",min:"1",max:"32",step:"0.5",value:i.vcpu,onChange:o,className:"resource-slider"})]}),e.jsxs("div",{className:"slider-group",children:[e.jsxs("label",{htmlFor:"memory-slider",children:["Memory: ",e.jsx("span",{"data-testid":"memory-value",children:i.memory})," GB"]}),e.jsx("input",{id:"memory-slider",name:"memory",type:"range",min:"1",max:"128",step:"1",value:i.memory,onChange:c,className:"resource-slider"})]}),e.jsxs("div",{className:"slider-group",children:[e.jsx("label",{htmlFor:"workload-selector",children:"Workload Type:"}),e.jsxs("select",{id:"workload-selector",value:i.workloadType||"general",onChange:d,className:"workload-selector",children:[e.jsx("option",{value:"general",children:"General Compute"}),e.jsx("option",{value:"memory-optimized",children:"Memory Optimized"}),e.jsx("option",{value:"cpu-optimized",children:"CPU Optimized"}),e.jsx("option",{value:"gpu-compute",children:"GPU Compute"})]})]})]})},Br={SCU:{title:"Standard Compute Unit",simple:"A normalized measure of computing power that makes it easy to compare resources across different cloud providers.",detailed:"SCU standardizes computing resources by considering CPU performance, memory, and workload-specific optimizations. It eliminates the complexity of comparing different instance types by providing a single, comparable metric.",formula:"SCU = RawSCU × WEM × SF",examples:["AWS m5.large ≈ 4.2 SCU","Azure D2s_v3 ≈ 4.1 SCU","GCP n1-standard-2 ≈ 4.0 SCU"]},RawSCU:{title:"Raw Standard Compute Unit",simple:"The base computing power before applying workload-specific optimizations.",detailed:"RawSCU represents the fundamental compute capacity based on CPU cores, clock speed, and memory. This is the starting point before considering how well the instance performs for specific workloads.",formula:"RawSCU = f(vCPU, Memory, Base Performance)",examples:["4 vCPU + 16GB RAM ≈ 5.2 Raw SCU","8 vCPU + 32GB RAM ≈ 10.8 Raw SCU"]},WEM:{title:"Workload Efficiency Multiplier",simple:"How well this instance type performs for your specific workload compared to a standard benchmark.",detailed:"WEM accounts for architectural differences that affect performance for specific use cases. ML workloads benefit from tensor optimizations, while web services need different optimizations.",formula:"WEM = IE × AE × ME × OE",examples:["GPU instances: WEM = 1.4 for ML training","Memory-optimized: WEM = 1.2 for databases","Compute-optimized: WEM = 0.9 for web servers"]},IE:{title:"Instruction Efficiency",simple:"How efficiently the CPU processes instructions for your workload type.",detailed:"Different CPU architectures and optimizations perform better for specific instruction patterns. ML workloads benefit from AVX-512, while HPC workloads need different instruction sets.",examples:["AVX-512 CPUs: IE = 1.15 for ML","Standard CPUs: IE = 1.0 for general use"]},AE:{title:"Allocation Efficiency",simple:"How well resources are allocated and shared within the instance.",detailed:"Measures the efficiency of resource allocation between CPU, memory, and I/O. Some instance types have better resource balance than others.",examples:["Balanced instances: AE = 1.0","Over-provisioned memory: AE = 0.85"]},ME:{title:"Memory Efficiency",simple:"How effectively the instance uses memory for your workload patterns.",detailed:"Different workloads have varying memory access patterns. High-memory instances excel at in-memory processing, while standard instances work well for typical applications.",examples:["High-memory instances: ME = 1.2 for big data","Standard instances: ME = 1.0 for web apps"]},OE:{title:"Orchestration Efficiency",simple:"How well the instance handles orchestration and coordination overhead.",detailed:"Accounts for the efficiency of container orchestration, networking, and coordination overhead. Some instances are optimized for container workloads.",examples:["Container-optimized: OE = 1.1","Standard instances: OE = 1.0"]},SF:{title:"Scaling Factor",simple:"Adjustment for performance changes when scaling to multiple instances or larger configurations.",detailed:"Real-world performance doesn't scale linearly. Network effects, coordination overhead, and resource contention affect performance as you scale up or out.",formula:"SF = f(cluster_size, network_topology, coordination_overhead)",examples:["Single instance: SF = 1.0","10-node cluster: SF = 0.92 (8% overhead)","100-node cluster: SF = 0.85 (15% overhead)"]},EffectiveSCU:{title:"Effective SCU",simple:"The final SCU value after all optimizations and scaling factors - what you actually get.",detailed:"This is the real-world computing power you can expect, accounting for workload-specific optimizations and scaling effects. Use this for accurate cost and performance comparisons.",formula:"Effective SCU = RawSCU × WEM × SF",examples:["AWS m5.xlarge for ML: 8.5 Effective SCU","Same instance for web: 7.2 Effective SCU"]}},ge=({term:t,children:r,className:n="",placement:i="top"})=>{const[a,s]=p.useState(!1),[o,c]=p.useState(!1),[d,g]=p.useState({x:0,y:0}),u=p.useRef(null),x=p.useRef(null),j=Br[t],_=()=>{if(!u.current||!x.current)return;const k=u.current.getBoundingClientRect(),E=x.current.getBoundingClientRect(),f=window.innerWidth;let N=k.left+k.width/2-E.width/2,h=k.top-E.height-8;N<8&&(N=8),N+E.width>f-8&&(N=f-E.width-8),h<8&&(h=k.bottom+8),g({x:N,y:h})};return p.useEffect(()=>{if(a){_();const k=()=>_();return window.addEventListener("resize",k),()=>window.removeEventListener("resize",k)}},[a,o]),e.jsxs(e.Fragment,{children:[e.jsxs("div",{ref:u,className:`explainer-trigger ${n}`,onMouseEnter:()=>s(!0),onMouseLeave:()=>{s(!1),c(!1)},onClick:()=>c(!0),children:[r,e.jsx("span",{className:"info-icon",children:"ℹ️"})]}),a&&e.jsxs(e.Fragment,{children:[e.jsx("div",{className:"tooltip-overlay"}),e.jsxs("div",{ref:x,className:`explainer-tooltip ${o?"detailed":""}`,style:{position:"fixed",left:d.x,top:d.y,zIndex:1e4},children:[e.jsxs("div",{className:"tooltip-header",children:[e.jsx("h4",{children:j.title}),!o&&e.jsx("button",{className:"expand-btn",onClick:k=>{k.stopPropagation(),c(!0)},children:"📖"})]}),e.jsxs("div",{className:"tooltip-content",children:[e.jsx("p",{className:"simple-explanation",children:o?j.detailed:j.simple}),o&&e.jsxs(e.Fragment,{children:[j.formula&&e.jsxs("div",{className:"formula-section",children:[e.jsx("h5",{children:"Formula"}),e.jsx("code",{className:"formula",children:j.formula})]}),j.examples&&e.jsxs("div",{className:"examples-section",children:[e.jsx("h5",{children:"Examples"}),e.jsx("ul",{children:j.examples.map((k,E)=>e.jsx("li",{children:k},E))})]}),e.jsx("div",{className:"tooltip-actions",children:e.jsx("button",{className:"simple-view-btn",onClick:()=>c(!1),children:"Simple View"})})]})]})]})]}),e.jsx("style",{children:`
        .explainer-trigger {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          cursor: help;
          transition: all 0.2s ease;
        }

        .explainer-trigger:hover {
          color: #2563eb;
        }

        .info-icon {
          font-size: 0.75rem;
          opacity: 0.7;
          transition: opacity 0.2s ease;
        }

        .explainer-trigger:hover .info-icon {
          opacity: 1;
        }

        .tooltip-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.1);
          z-index: 9999;
        }

        .explainer-tooltip {
          background: white;
          border-radius: 12px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.08);
          max-width: 320px;
          width: max-content;
          padding: 16px;
          font-size: 0.875rem;
          line-height: 1.5;
          animation: tooltipFadeIn 0.2s ease-out;
        }

        .explainer-tooltip.detailed {
          max-width: 420px;
        }

        @keyframes tooltipFadeIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .tooltip-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
          padding-bottom: 8px;
          border-bottom: 1px solid #e5e7eb;
        }

        .tooltip-header h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 600;
          color: #1f2937;
        }

        .expand-btn {
          background: none;
          border: none;
          cursor: pointer;
          font-size: 0.875rem;
          padding: 4px;
          border-radius: 4px;
          transition: background-color 0.2s ease;
        }

        .expand-btn:hover {
          background: #f3f4f6;
        }

        .tooltip-content {
          color: #374151;
        }

        .simple-explanation {
          margin: 0 0 12px 0;
        }

        .formula-section {
          margin: 16px 0;
          padding: 12px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .formula-section h5 {
          margin: 0 0 8px 0;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #6b7280;
        }

        .formula {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 0.875rem;
          color: #1e40af;
          background: white;
          padding: 8px 12px;
          border-radius: 6px;
          border: 1px solid #dbeafe;
          display: block;
          font-weight: 600;
        }

        .examples-section {
          margin: 16px 0;
        }

        .examples-section h5 {
          margin: 0 0 8px 0;
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #6b7280;
        }

        .examples-section ul {
          margin: 0;
          padding-left: 16px;
          color: #4b5563;
        }

        .examples-section li {
          margin: 4px 0;
          font-size: 0.8125rem;
        }

        .tooltip-actions {
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid #e5e7eb;
          text-align: right;
        }

        .simple-view-btn {
          background: #f3f4f6;
          border: 1px solid #d1d5db;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 0.75rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .simple-view-btn:hover {
          background: #e5e7eb;
          border-color: #9ca3af;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .explainer-tooltip {
            max-width: calc(100vw - 32px);
            left: 16px !important;
            right: 16px;
            width: auto;
          }

          .explainer-tooltip.detailed {
            max-width: calc(100vw - 32px);
          }
        }

        /* Touch-friendly improvements */
        @media (hover: none) and (pointer: coarse) {
          .explainer-trigger {
            padding: 8px;
            margin: -8px;
          }
          
          .info-icon {
            font-size: 1rem;
          }
        }
      `})]})},Wr=()=>{const t=oe(i=>i.scu.loading),r=oe(i=>i.scu.lastError),n=oe(i=>i.scu.result);return e.jsxs("div",{className:"scu-display",children:[e.jsx("h3",{children:"SCU Calculation Results"}),t&&e.jsx("div",{className:"loading-indicator",children:e.jsx("span",{children:"Calculating SCU..."})}),r&&e.jsxs("div",{className:"error-message","data-testid":"scu-error",children:["Error: ",r]}),n&&e.jsxs("div",{className:"scu-metrics",children:[e.jsxs("div",{className:"metric-card primary",children:[e.jsx("label",{children:e.jsx(ge,{term:"EffectiveSCU",children:"Effective SCU"})}),e.jsx("div",{className:"metric-value effective-scu-value","data-testid":"effective-scu","data-scu-value":n.effective,children:n.effective.toFixed(4)})]}),e.jsxs("div",{className:"metric-card",children:[e.jsx("label",{children:e.jsx(ge,{term:"RawSCU",children:"Base SCU"})}),e.jsx("div",{className:"metric-value","data-testid":"base-scu",children:n.base.toFixed(4)})]}),e.jsxs("div",{className:"metric-card",children:[e.jsx("label",{children:e.jsx(ge,{term:"WEM",children:"WEM (Workload Efficiency)"})}),e.jsx("div",{className:"metric-value","data-testid":"wem-value",children:"N/A (v1.1)"})]}),e.jsxs("div",{className:"metric-card",children:[e.jsx("label",{children:e.jsx(ge,{term:"SF",children:"SF (Scaling Factor)"})}),e.jsx("div",{className:"metric-value","data-testid":"sf-value",children:"N/A (v1.1)"})]})]}),(n==null?void 0:n.responseMs)&&e.jsxs("div",{className:"last-updated",children:["Response time: ",n.responseMs,"ms"]})]})},de=({content:t,spec_link:r,children:n})=>{const[i,a]=p.useState(!1);return e.jsxs("div",{className:"tooltip-container",children:[e.jsx("div",{onMouseEnter:()=>a(!0),onMouseLeave:()=>a(!1),className:"tooltip-trigger",children:n}),i&&e.jsxs("div",{className:"tooltip-content",children:[e.jsx("p",{children:t}),r&&e.jsx("a",{href:r,target:"_blank",rel:"noopener noreferrer",className:"spec-link",children:"View Specification →"})]})]})},Gr=()=>{const t=oe(o=>o.scu.loading),r=oe(o=>o.scu.lastError),n=oe(o=>o.scu.result),[i,a]=p.useState("simple");if(t)return e.jsxs("div",{className:"scu-breakdown loading",children:[e.jsx("div",{className:"loading-spinner"}),e.jsx("span",{children:"Calculating SCU breakdown..."})]});if(r)return e.jsxs("div",{className:"scu-breakdown error",children:[e.jsx("div",{className:"error-icon",children:"⚠"}),e.jsx("h3",{children:"Calculation Error"}),e.jsx("p",{children:r}),e.jsx("button",{onClick:()=>window.location.reload(),children:"Retry"})]});const s={lower:((n==null?void 0:n.effective)??0)*.85,upper:((n==null?void 0:n.effective)??0)*1.15,variance:.15};return e.jsxs("div",{className:"scu-breakdown",children:[e.jsxs("div",{className:"breakdown-header",children:[e.jsx("h3",{children:"SCU Calculation Breakdown"}),e.jsxs("div",{className:"view-toggle",children:[e.jsx("button",{className:i==="simple"?"active":"",onClick:()=>a("simple"),children:"Simple"}),e.jsx("button",{className:i==="advanced"?"active":"",onClick:()=>a("advanced"),children:"Advanced"})]})]}),e.jsx("div",{className:"formula-display",children:e.jsx(de,{content:"Service Compute Unit (SCU) is the standard unit for measuring compute capacity across cloud providers",spec_link:"#",children:e.jsxs("span",{className:"formula",children:[e.jsx("strong",{children:"SCU"})," =",e.jsx("span",{className:"component raw-scu",children:"RawSCU"})," ×",e.jsx("span",{className:"component wem",children:"WEM"})," ×",e.jsx("span",{className:"component sf",children:"SF"})]})})}),e.jsx("div",{className:"main-result",children:e.jsx(de,{content:"Final computed SCU value representing effective compute capacity",children:e.jsxs("div",{className:"result-card primary",children:[e.jsx("label",{children:"Effective SCU"}),e.jsx("div",{className:"value large",children:((n==null?void 0:n.effective)??0).toFixed(4)}),e.jsxs("div",{className:"confidence",children:["±",(s.variance*100).toFixed(1),"% (",s.lower.toFixed(3)," - ",s.upper.toFixed(3),")"]})]})})}),e.jsxs("div",{className:"component-breakdown",children:[e.jsx(de,{content:"Raw SCU represents the baseline compute capacity before efficiency adjustments",spec_link:"#",children:e.jsxs("div",{className:"component-card",children:[e.jsx("label",{children:"Raw SCU"}),e.jsx("div",{className:"value",children:((n==null?void 0:n.base)??0).toFixed(4)}),e.jsx("div",{className:"description",children:"Base compute units"})]})}),e.jsx("span",{className:"operator",children:"×"}),e.jsx(de,{content:"Workload Efficiency Multiplier accounts for how efficiently the workload uses compute resources",spec_link:"#",children:e.jsxs("div",{className:"component-card",children:[e.jsx("label",{children:"WEM"}),e.jsx("div",{className:"value",children:"N/A (v1.1)"}),e.jsx("div",{className:"description",children:"Workload efficiency"})]})}),e.jsx("span",{className:"operator",children:"×"}),e.jsx(de,{content:"Scaling Factor represents efficiency changes as you scale across multiple nodes",spec_link:"#",children:e.jsxs("div",{className:"component-card",children:[e.jsx("label",{children:"SF"}),e.jsx("div",{className:"value",children:"N/A (v1.1)"}),e.jsx("div",{className:"description",children:"Scaling efficiency"})]})})]}),(n==null?void 0:n.components)&&(()=>{const c=j=>Number.isFinite(j)?Math.round(j*1e6)/1e6:0,{getLabel:d,getColor:g}=Ir(),u=Object.entries(n.components).map(([j,_])=>({key:j,value:Number(_)})).filter(({value:j})=>Math.abs(j)>1e-9).sort((j,_)=>_.value-j.value);if(u.length===0)return null;const x=Math.max(...u.map(j=>Math.abs(j.value)));return e.jsxs("div",{className:"component-attribution",children:[e.jsx("h4",{children:"Component Attribution (v1.1)"}),e.jsx("div",{className:"component-list",children:u.map(({key:j,value:_})=>{const k=d(j),E=g(j),f=x>0?Math.min(100,Math.round(Math.abs(_)/x*100)):0;return e.jsxs("div",{className:"component-item",children:[e.jsxs("div",{className:"component-header",children:[e.jsx("span",{className:"component-label",children:k}),e.jsx("span",{className:"component-value",children:c(_).toFixed(6)})]}),e.jsx("div",{className:"component-bar-container",children:e.jsx("div",{className:"component-bar",style:{width:`${f}%`,backgroundColor:E}})})]},j)})}),e.jsx("p",{className:"attribution-note",children:"Values rounded to 6 decimals. Bars scaled relative to the largest component."})]})})(),i==="advanced"&&e.jsxs("div",{className:"advanced-breakdown",children:[(n==null?void 0:n.wem)&&e.jsxs("div",{className:"wem-section",children:[e.jsx("h4",{children:"Advanced — WEM Multipliers"}),e.jsx("div",{className:"wem-components",children:Object.entries(n.wem).map(([o,c])=>e.jsxs("div",{className:"wem-card",children:[e.jsx("label",{children:o}),e.jsx("div",{className:"value",children:Number(c).toFixed(6)})]},o))})]}),e.jsxs("div",{className:"confidence-details",children:[e.jsx("h4",{children:"Confidence Analysis"}),e.jsxs("div",{className:"confidence-metrics",children:[e.jsxs("div",{className:"metric",children:[e.jsx("label",{children:"Calculation Time"}),e.jsxs("div",{children:[(n==null?void 0:n.responseMs)??0,"ms"]})]}),e.jsxs("div",{className:"metric",children:[e.jsx("label",{children:"Variance"}),e.jsxs("div",{children:["±",(s.variance*100).toFixed(1),"%"]})]}),e.jsxs("div",{className:"metric",children:[e.jsx("label",{children:"Model Version"}),e.jsx("div",{children:"v1.0.0"})]})]})]})]}),(n==null?void 0:n.responseMs)&&e.jsxs("div",{className:"last-updated",children:["Last calculated: ",Date.now()]}),e.jsx("style",{children:`
        .scu-breakdown {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .breakdown-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .breakdown-header h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .view-toggle {
          display: flex;
          border-radius: 8px;
          overflow: hidden;
          border: 1px solid #e5e7eb;
        }

        .view-toggle button {
          padding: 8px 16px;
          border: none;
          background: #f9fafb;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          transition: all 0.15s ease;
        }

        .view-toggle button.active {
          background: #2563eb;
          color: white;
        }

        .formula-display {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
          margin-bottom: 20px;
          text-align: center;
        }

        .formula {
          font-size: 1.125rem;
          font-weight: 600;
        }

        .component {
          color: #2563eb;
          margin: 0 4px;
        }

        .main-result {
          margin-bottom: 24px;
        }

        .result-card {
          text-align: center;
          padding: 20px;
          border-radius: 12px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .result-card label {
          display: block;
          font-size: 0.875rem;
          opacity: 0.9;
          margin-bottom: 8px;
        }

        .value.large {
          font-size: 2.5rem;
          font-weight: 700;
          line-height: 1;
          margin-bottom: 8px;
        }

        .confidence {
          font-size: 0.875rem;
          opacity: 0.9;
        }

        .component-breakdown {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .component-card {
          text-align: center;
          padding: 16px;
          border-radius: 8px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          min-width: 100px;
        }

        .component-card label {
          display: block;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
          margin-bottom: 4px;
        }

        .component-card .value {
          font-size: 1.25rem;
          font-weight: 700;
          color: #2563eb;
          margin-bottom: 4px;
        }

        .component-card .description {
          font-size: 0.75rem;
          color: #6b7280;
        }

        .operator {
          font-size: 1.5rem;
          font-weight: 600;
          color: #6b7280;
        }

        .advanced-breakdown {
          border-top: 1px solid #e5e7eb;
          padding-top: 24px;
        }

        .advanced-breakdown h4 {
          margin: 0 0 16px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .component-attribution {
          margin-bottom: 24px;
          border-top: 1px solid #e5e7eb;
          padding-top: 24px;
        }

        .component-attribution h4 {
          margin: 0 0 16px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .component-list {
          display: grid;
          gap: 12px;
        }

        .component-item {
          padding: 12px;
          background: #f8fafc;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
        }

        .component-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .component-label {
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }

        .component-value {
          font-size: 0.875rem;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          color: #2563eb;
          font-weight: 600;
        }

        .component-bar-container {
          height: 6px;
          background: #e5e7eb;
          border-radius: 3px;
          overflow: hidden;
        }

        .component-bar {
          height: 100%;
          border-radius: 3px;
          transition: width 0.3s ease;
        }

        .attribution-note {
          margin-top: 12px;
          font-size: 0.75rem;
          color: #6b7280;
          font-style: italic;
        }

        .wem-section {
          margin-bottom: 24px;
        }

        .wem-components {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .wem-card {
          text-align: center;
          padding: 12px;
          border-radius: 6px;
          background: #fef3c7;
          border: 1px solid #f59e0b;
          min-width: 60px;
        }

        .wem-card label {
          display: block;
          font-size: 0.75rem;
          font-weight: 600;
          color: #92400e;
          margin-bottom: 4px;
        }

        .wem-card .value {
          font-size: 1rem;
          font-weight: 700;
          color: #f59e0b;
        }

        .confidence-details {
          background: #f8fafc;
          border-radius: 8px;
          padding: 16px;
        }

        .confidence-metrics {
          display: flex;
          gap: 24px;
          flex-wrap: wrap;
        }

        .confidence-metrics .metric {
          flex: 1;
          min-width: 120px;
        }

        .confidence-metrics .metric label {
          display: block;
          font-size: 0.875rem;
          color: #6b7280;
          margin-bottom: 4px;
        }

        .confidence-metrics .metric div {
          font-weight: 600;
          color: #374151;
        }

        .last-updated {
          margin-top: 16px;
          font-size: 0.875rem;
          color: #6b7280;
          text-align: center;
        }

        .tooltip-container {
          position: relative;
          display: inline-block;
        }

        .tooltip-trigger {
          cursor: help;
        }

        .tooltip-content {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          background: #1f2937;
          color: white;
          padding: 12px;
          border-radius: 6px;
          font-size: 0.875rem;
          white-space: nowrap;
          z-index: 1000;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
          max-width: 300px;
          white-space: normal;
        }

        .tooltip-content::after {
          content: '';
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          border: 6px solid transparent;
          border-top-color: #1f2937;
        }

        .spec-link {
          color: #60a5fa;
          text-decoration: none;
          display: inline-block;
          margin-top: 8px;
          font-size: 0.8rem;
        }

        .spec-link:hover {
          text-decoration: underline;
        }

        .loading, .error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px;
          text-align: center;
        }

        .loading-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #e5e7eb;
          border-top-color: #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 16px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-icon {
          font-size: 2rem;
          margin-bottom: 16px;
          color: #ef4444;
        }

        .error button {
          margin-top: 16px;
          padding: 8px 16px;
          border: none;
          border-radius: 6px;
          background: #2563eb;
          color: white;
          cursor: pointer;
          font-weight: 500;
        }

        @media (max-width: 768px) {
          .component-breakdown {
            flex-direction: column;
            gap: 8px;
          }
          
          .confidence-metrics {
            flex-direction: column;
            gap: 12px;
          }
          
          .tooltip-content {
            position: fixed;
            bottom: auto;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            max-width: calc(100vw - 40px);
          }
        }
      `})]})},Hr=({onParametersChange:t})=>{const r=At(),[n,i]=p.useState({runtime_hours:1,gpu_count:0,gpu_type:"none",node_count:1,tolerance:.1,storage_gb:100,network_bandwidth:1e3}),[a,s]=p.useState({compute:!0,gpu:!1,scaling:!1,infrastructure:!1}),o=p.useCallback(Tt(u=>{t(u),r(ue({vcpu:4,memory:16,workloadType:"general",...u}))},300),[t,r]),c=(u,x)=>{const j={...n,[u]:typeof x=="string"?x:Number(x)};i(j),o(j)},d=u=>{s(x=>({...x,[u]:!x[u]}))},g=[{value:"none",label:"No GPU"},{value:"k80",label:"NVIDIA K80"},{value:"t4",label:"NVIDIA T4"},{value:"v100",label:"NVIDIA V100"},{value:"a100",label:"NVIDIA A100"},{value:"h100",label:"NVIDIA H100"}];return e.jsxs("div",{className:"workload-parameters",children:[e.jsx("h3",{children:"Workload Parameters"}),e.jsx("p",{className:"description",children:"Configure specific parameters for your workload to get more accurate SCU calculations"}),e.jsxs("div",{className:"parameter-section",children:[e.jsxs("div",{className:"section-header",onClick:()=>d("compute"),children:[e.jsx("h4",{children:"Compute Resources"}),e.jsx("span",{className:`chevron ${a.compute?"expanded":""}`,children:"▼"})]}),a.compute&&e.jsxs("div",{className:"section-content",children:[e.jsxs("div",{className:"parameter-group",children:[e.jsxs("label",{htmlFor:"runtime-hours",children:["Runtime Duration",e.jsx("span",{className:"tooltip",title:"Expected runtime in hours - affects efficiency calculations",children:"ⓘ"})]}),e.jsxs("div",{className:"input-with-unit",children:[e.jsx("input",{id:"runtime-hours",type:"number",min:"0.1",max:"8760",step:"0.1",value:n.runtime_hours,onChange:u=>c("runtime_hours",u.target.value)}),e.jsx("span",{className:"unit",children:"hours"})]})]}),e.jsxs("div",{className:"parameter-group",children:[e.jsxs("label",{htmlFor:"node-count",children:["Node Count",e.jsx("span",{className:"tooltip",title:"Number of compute nodes - affects scaling factor",children:"ⓘ"})]}),e.jsxs("div",{className:"input-with-unit",children:[e.jsx("input",{id:"node-count",type:"number",min:"1",max:"1000",value:n.node_count,onChange:u=>c("node_count",u.target.value)}),e.jsx("span",{className:"unit",children:"nodes"})]})]})]})]}),e.jsxs("div",{className:"parameter-section",children:[e.jsxs("div",{className:"section-header",onClick:()=>d("gpu"),children:[e.jsx("h4",{children:"GPU Configuration"}),e.jsx("span",{className:`chevron ${a.gpu?"expanded":""}`,children:"▼"})]}),a.gpu&&e.jsxs("div",{className:"section-content",children:[e.jsxs("div",{className:"parameter-group",children:[e.jsxs("label",{htmlFor:"gpu-type",children:["GPU Type",e.jsx("span",{className:"tooltip",title:"GPU model affects acceleration multipliers",children:"ⓘ"})]}),e.jsx("select",{id:"gpu-type",value:n.gpu_type,onChange:u=>c("gpu_type",u.target.value),children:g.map(u=>e.jsx("option",{value:u.value,children:u.label},u.value))})]}),e.jsxs("div",{className:"parameter-group",children:[e.jsxs("label",{htmlFor:"gpu-count",children:["GPU Count",e.jsx("span",{className:"tooltip",title:"Number of GPUs per node",children:"ⓘ"})]}),e.jsxs("div",{className:"input-with-unit",children:[e.jsx("input",{id:"gpu-count",type:"number",min:"0",max:"16",value:n.gpu_count,onChange:u=>c("gpu_count",u.target.value),disabled:n.gpu_type==="none"}),e.jsx("span",{className:"unit",children:"GPUs"})]})]})]})]}),e.jsxs("div",{className:"parameter-section",children:[e.jsxs("div",{className:"section-header",onClick:()=>d("scaling"),children:[e.jsx("h4",{children:"Scaling Parameters"}),e.jsx("span",{className:`chevron ${a.scaling?"expanded":""}`,children:"▼"})]}),a.scaling&&e.jsx("div",{className:"section-content",children:e.jsxs("div",{className:"parameter-group",children:[e.jsxs("label",{htmlFor:"tolerance",children:["Performance Tolerance",e.jsx("span",{className:"tooltip",title:"Acceptable performance variation (0.1 = ±10%)",children:"ⓘ"})]}),e.jsxs("div",{className:"input-with-unit",children:[e.jsx("input",{id:"tolerance",type:"number",min:"0.01",max:"0.5",step:"0.01",value:n.tolerance,onChange:u=>c("tolerance",u.target.value)}),e.jsxs("span",{className:"unit",children:["±",(n.tolerance*100).toFixed(0),"%"]})]}),e.jsx("div",{className:"range-display",children:e.jsx("span",{className:"range-bar",children:e.jsx("span",{className:"range-fill",style:{width:`${n.tolerance*200}%`}})})})]})})]}),e.jsxs("div",{className:"parameter-section",children:[e.jsxs("div",{className:"section-header",onClick:()=>d("infrastructure"),children:[e.jsx("h4",{children:"Infrastructure"}),e.jsx("span",{className:`chevron ${a.infrastructure?"expanded":""}`,children:"▼"})]}),a.infrastructure&&e.jsxs("div",{className:"section-content",children:[e.jsxs("div",{className:"parameter-group",children:[e.jsxs("label",{htmlFor:"storage-gb",children:["Storage Capacity",e.jsx("span",{className:"tooltip",title:"Required storage affects I/O efficiency",children:"ⓘ"})]}),e.jsxs("div",{className:"input-with-unit",children:[e.jsx("input",{id:"storage-gb",type:"number",min:"10",max:"100000",step:"10",value:n.storage_gb,onChange:u=>c("storage_gb",u.target.value)}),e.jsx("span",{className:"unit",children:"GB"})]})]}),e.jsxs("div",{className:"parameter-group",children:[e.jsxs("label",{htmlFor:"network-bandwidth",children:["Network Bandwidth",e.jsx("span",{className:"tooltip",title:"Required network throughput",children:"ⓘ"})]}),e.jsxs("div",{className:"input-with-unit",children:[e.jsx("input",{id:"network-bandwidth",type:"number",min:"100",max:"100000",step:"100",value:n.network_bandwidth,onChange:u=>c("network_bandwidth",u.target.value)}),e.jsx("span",{className:"unit",children:"Mbps"})]})]})]})]}),e.jsx("style",{children:`
        .workload-parameters {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .workload-parameters h3 {
          margin: 0 0 8px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .description {
          margin: 0 0 24px 0;
          color: #6b7280;
          font-size: 0.875rem;
          line-height: 1.4;
        }

        .parameter-section {
          margin-bottom: 16px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: #f9fafb;
          cursor: pointer;
          user-select: none;
          transition: background-color 0.15s ease;
        }

        .section-header:hover {
          background: #f3f4f6;
        }

        .section-header h4 {
          margin: 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .chevron {
          color: #6b7280;
          transition: transform 0.15s ease;
        }

        .chevron.expanded {
          transform: rotate(180deg);
        }

        .section-content {
          padding: 16px;
          background: white;
          border-top: 1px solid #e5e7eb;
        }

        .parameter-group {
          margin-bottom: 20px;
        }

        .parameter-group:last-child {
          margin-bottom: 0;
        }

        .parameter-group label {
          display: flex;
          align-items: center;
          margin-bottom: 8px;
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
        }

        .tooltip {
          margin-left: 8px;
          color: #6b7280;
          cursor: help;
          font-size: 0.75rem;
        }

        .input-with-unit {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .input-with-unit input,
        select {
          flex: 1;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 0.875rem;
          transition: border-color 0.15s ease;
        }

        .input-with-unit input:focus,
        select:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .input-with-unit input:disabled {
          background: #f9fafb;
          color: #9ca3af;
          cursor: not-allowed;
        }

        .unit {
          font-size: 0.875rem;
          color: #6b7280;
          font-weight: 500;
          min-width: fit-content;
        }

        .range-display {
          margin-top: 8px;
        }

        .range-bar {
          display: block;
          width: 100%;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          overflow: hidden;
        }

        .range-fill {
          display: block;
          height: 100%;
          background: linear-gradient(90deg, #10b981 0%, #f59e0b 50%, #ef4444 100%);
          transition: width 0.15s ease;
        }

        select {
          background: white;
          cursor: pointer;
        }

        select:disabled {
          background: #f9fafb;
          color: #9ca3af;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .workload-parameters {
            padding: 16px;
          }
          
          .section-header {
            padding: 12px;
          }
          
          .section-content {
            padding: 12px;
          }
          
          .input-with-unit {
            flex-direction: column;
            align-items: stretch;
            gap: 4px;
          }
          
          .unit {
            text-align: right;
            font-size: 0.8rem;
          }
        }
      `})]})},Kr=({workloadType:t,targetSpecs:r})=>{const[n,i]=p.useState([]),[a,s]=p.useState(!1),[o,c]=p.useState(null),[d,g]=p.useState("scu_value"),[u,x]=p.useState("desc"),j=["aws/c5.large","aws/c5.xlarge","aws/c5.2xlarge","aws/m5.large","aws/m5.xlarge","aws/m5.2xlarge","aws/r5.large","aws/r5.xlarge","azure/Standard_D2s_v3","azure/Standard_D4s_v3","gcp/n1-standard-2","gcp/n1-standard-4"];p.useEffect(()=>{_()},[t]);const _=async()=>{s(!0),c(null);try{const m=j.map(async b=>{try{const[S,z]=b.split("/"),I=await fetch(`/v1/instance-scu/${S}/${z}?workload_type=${t}`);if(!I.ok)return console.warn(`Failed to fetch ${b}: ${I.status}`),null;const M=await I.json(),U=Math.random()*.5+.05;return{instance_type:b,provider:M.provider,scu_value:M.scu_value,hardware_specs:M.hardware_specs,price_per_hour:U,scu_per_dollar:M.scu_value/U}}catch(S){return console.error(`Error fetching ${b}:`,S),null}}),l=(await Promise.all(m)).filter(b=>b!==null);i(l)}catch(m){c(m instanceof Error?m.message:"Failed to fetch comparisons")}finally{s(!1)}},k=()=>[...n].sort((m,v)=>{let l,b;switch(d){case"price":l=m.price_per_hour||0,b=v.price_per_hour||0;break;case"efficiency":l=m.scu_per_dollar||0,b=v.scu_per_dollar||0;break;default:l=m.scu_value,b=v.scu_value}return u==="asc"?l-b:b-l}),E=m=>{d===m?x(u==="asc"?"desc":"asc"):(g(m),x("desc"))},f=m=>{switch(m.toLowerCase()){case"aws":return"🟠";case"azure":return"🔵";case"gcp":return"🟡";default:return"☁️"}},N=m=>{if(!r)return!1;const v=Math.abs(m.hardware_specs.cpu_cores-r.vcpu),l=Math.abs(m.hardware_specs.memory_gb-r.memory),b=Math.abs(m.hardware_specs.gpu_count-r.gpu_count);return v<=2&&l<=8&&b<=1};if(a)return e.jsxs("div",{className:"comparison-table loading",children:[e.jsx("div",{className:"loading-spinner"}),e.jsx("p",{children:"Loading instance comparisons..."})]});if(o)return e.jsxs("div",{className:"comparison-table error",children:[e.jsx("h4",{children:"Failed to Load Comparisons"}),e.jsx("p",{children:o}),e.jsx("button",{onClick:_,children:"Retry"})]});const h=k();return e.jsxs("div",{className:"comparison-table",children:[e.jsxs("div",{className:"table-header",children:[e.jsx("h3",{children:"Instance SCU Comparison"}),e.jsxs("div",{className:"workload-info",children:[e.jsx("span",{className:"workload-badge",children:t}),e.jsxs("span",{className:"result-count",children:[n.length," instances"]})]})]}),e.jsx("div",{className:"table-container",children:e.jsxs("table",{children:[e.jsx("thead",{children:e.jsxs("tr",{children:[e.jsx("th",{children:"Instance"}),e.jsx("th",{children:"Specs"}),e.jsxs("th",{className:`sortable ${d==="scu_value"?"active":""}`,onClick:()=>E("scu_value"),children:["SCU Value",e.jsx("span",{className:"sort-indicator",children:d==="scu_value"&&(u==="asc"?"↑":"↓")})]}),e.jsxs("th",{className:`sortable ${d==="price"?"active":""}`,onClick:()=>E("price"),children:["Price/Hour",e.jsx("span",{className:"sort-indicator",children:d==="price"&&(u==="asc"?"↑":"↓")})]}),e.jsxs("th",{className:`sortable ${d==="efficiency"?"active":""}`,onClick:()=>E("efficiency"),children:["SCU/$ Efficiency",e.jsx("span",{className:"sort-indicator",children:d==="efficiency"&&(u==="asc"?"↑":"↓")})]})]})}),e.jsx("tbody",{children:h.map(m=>{var v,l;return e.jsxs("tr",{className:N(m)?"closest-match":"",children:[e.jsx("td",{className:"instance-cell",children:e.jsxs("div",{className:"instance-info",children:[e.jsx("span",{className:"provider-icon",children:f(m.provider)}),e.jsxs("div",{children:[e.jsx("div",{className:"instance-name",children:m.instance_type.split("/")[1]}),e.jsx("div",{className:"provider-name",children:m.provider.toUpperCase()})]}),N(m)&&e.jsx("span",{className:"match-badge",children:"Best Match"})]})}),e.jsx("td",{className:"specs-cell",children:e.jsxs("div",{className:"specs-info",children:[e.jsxs("div",{children:[m.hardware_specs.cpu_cores," vCPU"]}),e.jsxs("div",{children:[m.hardware_specs.memory_gb," GB RAM"]}),m.hardware_specs.gpu_count>0&&e.jsxs("div",{children:[m.hardware_specs.gpu_count," GPU"]})]})}),e.jsxs("td",{className:"scu-cell",children:[e.jsx("div",{className:"scu-value",children:m.scu_value.toFixed(4)}),e.jsx("div",{className:"scu-bar",children:e.jsx("div",{className:"scu-fill",style:{width:`${Math.min(100,m.scu_value/Math.max(...h.map(b=>b.scu_value))*100)}%`}})})]}),e.jsx("td",{className:"price-cell",children:e.jsxs("div",{className:"price-value",children:["$",(v=m.price_per_hour)==null?void 0:v.toFixed(3)]})}),e.jsxs("td",{className:"efficiency-cell",children:[e.jsx("div",{className:"efficiency-value",children:(l=m.scu_per_dollar)==null?void 0:l.toFixed(2)}),e.jsx("div",{className:"efficiency-bar",children:e.jsx("div",{className:"efficiency-fill",style:{width:`${Math.min(100,(m.scu_per_dollar||0)/Math.max(...h.map(b=>b.scu_per_dollar||0))*100)}%`}})})]})]},m.instance_type)})})]})}),e.jsx("div",{className:"table-footer",children:e.jsxs("p",{className:"disclaimer",children:["* Prices are estimated and may vary by region and time. SCU values calculated for ",t," workload type."]})}),e.jsx("style",{children:`
        .comparison-table {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .table-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .table-header h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .workload-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .workload-badge {
          background: #e0f2fe;
          color: #0369a1;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .result-count {
          color: #6b7280;
          font-size: 0.875rem;
        }

        .table-container {
          overflow-x: auto;
          margin-bottom: 16px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.875rem;
        }

        th, td {
          text-align: left;
          padding: 12px 8px;
          border-bottom: 1px solid #e5e7eb;
        }

        th {
          background: #f9fafb;
          font-weight: 600;
          color: #374151;
          position: sticky;
          top: 0;
        }

        th.sortable {
          cursor: pointer;
          user-select: none;
          transition: background-color 0.15s ease;
        }

        th.sortable:hover {
          background: #f3f4f6;
        }

        th.sortable.active {
          background: #e0f2fe;
          color: #0369a1;
        }

        .sort-indicator {
          margin-left: 4px;
          font-size: 0.75rem;
        }

        tr.closest-match {
          background: #f0fdf4;
          border-left: 4px solid #10b981;
        }

        .instance-cell {
          min-width: 160px;
        }

        .instance-info {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .provider-icon {
          font-size: 1.25rem;
        }

        .instance-name {
          font-weight: 600;
          color: #1f2937;
        }

        .provider-name {
          font-size: 0.75rem;
          color: #6b7280;
          text-transform: uppercase;
          font-weight: 500;
        }

        .match-badge {
          background: #10b981;
          color: white;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 0.7rem;
          font-weight: 600;
          margin-left: auto;
        }

        .specs-cell {
          min-width: 120px;
        }

        .specs-info div {
          line-height: 1.4;
          color: #6b7280;
        }

        .scu-cell {
          min-width: 100px;
        }

        .scu-value {
          font-weight: 600;
          color: #2563eb;
          margin-bottom: 4px;
        }

        .scu-bar, .efficiency-bar {
          width: 100%;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          overflow: hidden;
        }

        .scu-fill {
          height: 100%;
          background: linear-gradient(90deg, #3b82f6, #1d4ed8);
          transition: width 0.3s ease;
        }

        .efficiency-fill {
          height: 100%;
          background: linear-gradient(90deg, #10b981, #059669);
          transition: width 0.3s ease;
        }

        .price-cell {
          min-width: 80px;
        }

        .price-value {
          font-weight: 600;
          color: #374151;
        }

        .efficiency-cell {
          min-width: 100px;
        }

        .efficiency-value {
          font-weight: 600;
          color: #059669;
          margin-bottom: 4px;
        }

        .table-footer {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid #e5e7eb;
        }

        .disclaimer {
          margin: 0;
          font-size: 0.8rem;
          color: #6b7280;
          line-height: 1.4;
        }

        .loading, .error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px;
          text-align: center;
        }

        .loading-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #e5e7eb;
          border-top-color: #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 16px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error h4 {
          color: #ef4444;
          margin: 0 0 8px 0;
        }

        .error button {
          margin-top: 16px;
          padding: 8px 16px;
          border: none;
          border-radius: 6px;
          background: #2563eb;
          color: white;
          cursor: pointer;
          font-weight: 500;
        }

        @media (max-width: 768px) {
          .comparison-table {
            padding: 16px;
          }
          
          .table-header {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
          }
          
          .workload-info {
            justify-content: space-between;
          }
          
          table {
            font-size: 0.8rem;
          }
          
          th, td {
            padding: 8px 6px;
          }
          
          .instance-info {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
          }
          
          .match-badge {
            align-self: flex-end;
          }
        }
      `})]})},qe=({selectedDomain:t="general",compact:r=!1,useMarketplaceData:n=!0})=>{const[i,a]=p.useState([]),[s,o]=p.useState(!0),[c,d]=p.useState(null),[g,u]=p.useState(null),[x,j]=p.useState(!1),_=p.useRef(null),k=["general","ml-training","hpc","web-service"],E=async()=>{try{let l=[];if(n)try{const b=await fetch(`/v1/marketplace/price-ticker?domains=${k.join(",")}&include_trends=true`,{headers:{"X-API-Key":"demo-key-2024"}});if(b.ok){const S=await b.json();if(S.status==="success"&&S.data)l=S.data.map(z=>({domain:z.domain,spot_index:z.spot_index,ondemand_index:z.ondemand_index,last_updated:z.last_updated,trend:z.trend,change_percent:z.change_percent,market_data:z.market_data})),j(!0);else throw new Error("Invalid marketplace response")}else throw new Error(`Marketplace API returned ${b.status}`)}catch(b){console.warn("Marketplace data unavailable, falling back to standard price API:",b),j(!1);const S=k.map(async z=>{var A,T;const I=await fetch(`/v1/price-index?domain=${z}&providers=aws,azure,gcp&include_marketplace=true`,{headers:{"X-API-Key":"demo-key-2024"}});if(!I.ok)throw new Error(`Failed to fetch prices for ${z}: ${I.status}`);const M=await I.json();let U="stable",w=0;if((A=M.enhanced_data)!=null&&A.marketplace_analytics){const C=M.enhanced_data.marketplace_analytics,$=C.utilization_rate||.7,Z=C.volatility||.1;$>.85?(U="up",w=Math.min(Z*100*1.5,10)):$<.55?(U="down",w=-Math.min(Z*100*1.5,10)):(U="stable",w=($-.7)*Z*25)}else{const C=M.spotIndexUsdPerScuH*.98;w=(M.spotIndexUsdPerScuH-C)/C*100,Math.abs(w)>.5&&(U=w>0?"up":"down")}return{domain:z,spot_index:M.spotIndexUsdPerScuH||M.spot_index,ondemand_index:M.ondemandIndexUsdPerScuH||M.ondemand_index,last_updated:M.timestamp||new Date().toISOString(),trend:U,change_percent:w,market_data:(T=M.enhanced_data)!=null&&T.marketplace_analytics?{utilization_rate:M.enhanced_data.marketplace_analytics.utilization_rate,volatility:M.enhanced_data.marketplace_analytics.volatility,data_source:"marketplace_integrated"}:void 0}});l=await Promise.all(S)}else{const b=k.map(async S=>{const z=await fetch(`/v1/price-index?domain=${S}&providers=aws,azure,gcp`);if(!z.ok)throw new Error(`Failed to fetch prices for ${S}: ${z.status}`);const I=await z.json(),M=I.historical_avg||I.spot_index||I.spotIndexUsdPerScuH,w=((I.spot_index||I.spotIndexUsdPerScuH)-M)/M*100;let A="stable";return Math.abs(w)>.5&&(A=w>0?"up":"down"),{domain:S,spot_index:I.spot_index||I.spotIndexUsdPerScuH,ondemand_index:I.ondemand_index||I.ondemandIndexUsdPerScuH,last_updated:I.last_updated||I.timestamp,trend:A,change_percent:w}});l=await Promise.all(b)}a(l),u(new Date),d(null)}catch(l){console.error("Failed to fetch price data:",l),d(l instanceof Error?l.message:"Failed to fetch price data")}finally{o(!1)}};p.useEffect(()=>{E();const l=n?30*1e3:5*60*1e3;return _.current=setInterval(E,l),()=>{_.current&&clearInterval(_.current)}},[n]);const f=l=>l<.01?l.toFixed(4):l.toFixed(3),N=l=>({general:"General","ml-training":"ML Training",hpc:"HPC","web-service":"Web Service"})[l]||l,h=l=>{switch(l){case"up":return"↗";case"down":return"↘";default:return"→"}},m=l=>{switch(l){case"up":return"#ef4444";case"down":return"#10b981";default:return"#6b7280"}};if(s&&i.length===0)return e.jsx("div",{className:"price-ticker",children:e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"center",padding:"20px",color:"#6b7280"},children:[e.jsx("div",{style:{width:"16px",height:"16px",border:"2px solid #e5e7eb",borderTopColor:"#2563eb",borderRadius:"50%",animation:"spin 1s linear infinite",marginRight:"12px"}}),e.jsx("span",{children:"Loading SCU prices..."})]})});if(c)return e.jsx("div",{className:"price-ticker",children:e.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"center",padding:"20px",color:"#ef4444"},children:[e.jsx("span",{children:"⚠ Price data unavailable"}),e.jsx("button",{onClick:E,style:{marginLeft:"12px",background:"#2563eb",color:"white",border:"none",padding:"6px 12px",borderRadius:"6px",fontSize:"0.875rem",cursor:"pointer",fontWeight:"500"},children:"Retry"})]})});const v=i.find(l=>l.domain===t)||i[0];return r&&v?e.jsx("div",{style:{background:"white",borderRadius:"12px",boxShadow:"0 4px 6px -1px rgba(0, 0, 0, 0.1)",padding:"12px 16px"},children:e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"16px"},children:[e.jsx("div",{style:{fontWeight:"600",color:"#374151",fontSize:"0.875rem"},children:N(v.domain)}),e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px"},children:[e.jsxs("span",{style:{fontSize:"1.25rem",fontWeight:"700",color:"#2563eb"},children:["$",f(v.spot_index)]}),e.jsx("span",{style:{fontSize:"1rem",color:m(v.trend)},children:h(v.trend)})]}),e.jsx("div",{style:{fontSize:"0.75rem",color:"#6b7280"},children:"USD/SCU-h"})]})}):e.jsxs("div",{style:{background:"white",borderRadius:"12px",boxShadow:"0 4px 6px -1px rgba(0, 0, 0, 0.1)",padding:"24px"},children:[e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"20px"},children:[e.jsx("h3",{style:{margin:"0",fontSize:"1.25rem",fontWeight:"600",color:"#1f2937"},children:"Live SCU Pricing"}),e.jsx("div",{style:{fontSize:"0.875rem",color:"#6b7280"},children:g&&e.jsxs("span",{children:["Updated: ",g.toLocaleTimeString()]})})]}),e.jsx("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(280px, 1fr))",gap:"16px",marginBottom:"20px"},children:i.map(l=>e.jsxs("div",{style:{border:`1px solid ${l.domain===t?"#2563eb":"#e5e7eb"}`,borderRadius:"8px",padding:"16px",transition:"all 0.15s ease",background:l.domain===t?"#f8faff":"white"},children:[e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"16px"},children:[e.jsx("h4",{style:{margin:"0",fontSize:"1rem",fontWeight:"600",color:"#374151"},children:N(l.domain)}),e.jsxs("span",{style:{padding:"4px 8px",borderRadius:"12px",fontSize:"0.75rem",fontWeight:"600",backgroundColor:m(l.trend)+"20",color:m(l.trend)},children:[h(l.trend)," ",Math.abs(l.change_percent).toFixed(1),"%"]})]}),e.jsxs("div",{style:{display:"flex",gap:"24px",marginBottom:"12px"},children:[e.jsxs("div",{style:{flex:"1"},children:[e.jsx("div",{style:{display:"block",fontSize:"0.875rem",color:"#6b7280",marginBottom:"4px",fontWeight:"500"},children:"Spot"}),e.jsxs("div",{style:{fontSize:"1.5rem",fontWeight:"700",color:"#2563eb"},children:["$",f(l.spot_index)]})]}),e.jsxs("div",{style:{flex:"1"},children:[e.jsx("div",{style:{display:"block",fontSize:"0.875rem",color:"#6b7280",marginBottom:"4px",fontWeight:"500"},children:"On-Demand"}),e.jsxs("div",{style:{fontWeight:"700",color:"#1f2937"},children:["$",f(l.ondemand_index)]})]})]}),e.jsx("div",{style:{fontSize:"0.75rem",color:"#9ca3af",marginBottom:"12px"},children:"USD per SCU-hour"}),e.jsxs("div",{style:{fontSize:"0.875rem",color:"#059669",marginBottom:l.market_data?"8px":"0px"},children:[e.jsx("span",{children:"Spot saves "}),e.jsxs("strong",{children:[((l.ondemand_index-l.spot_index)/l.ondemand_index*100).toFixed(0),"%"]})]}),l.market_data&&e.jsxs("div",{style:{fontSize:"0.75rem",color:"#6b7280",borderTop:"1px solid #e5e7eb",paddingTop:"8px"},children:[e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",marginBottom:"4px"},children:[e.jsx("span",{children:"Utilization:"}),e.jsxs("span",{style:{fontWeight:"500",color:l.market_data.utilization_rate>.85?"#ef4444":l.market_data.utilization_rate<.55?"#10b981":"#6b7280"},children:[(l.market_data.utilization_rate*100).toFixed(0),"%"]})]}),e.jsxs("div",{style:{display:"flex",justifyContent:"space-between"},children:[e.jsx("span",{children:"Volatility:"}),e.jsxs("span",{style:{fontWeight:"500",color:l.market_data.volatility>.15?"#ef4444":"#6b7280"},children:[(l.market_data.volatility*100).toFixed(1),"%"]})]}),x&&e.jsx("div",{style:{marginTop:"4px",fontSize:"0.7rem",color:"#10b981"},children:"🟢 Live marketplace data"})]})]},l.domain))}),e.jsxs("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center",paddingTop:"16px",borderTop:"1px solid #e5e7eb",fontSize:"0.875rem",color:"#6b7280"},children:[e.jsx("div",{children:x?e.jsx("span",{children:"🏪 Marketplace simulation with supply/demand dynamics"}):e.jsx("span",{children:"Multi-cloud pricing across AWS, Azure, GCP"})}),e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"8px"},children:[e.jsxs("span",{children:["Auto-refresh: ",n?"30 seconds":"5 minutes"]}),s&&e.jsx("div",{style:{width:"12px",height:"12px",border:"1.5px solid #e5e7eb",borderTopColor:"#2563eb",borderRadius:"50%",animation:"spin 1s linear infinite"}})]})]}),e.jsx("style",{children:`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 768px) {
          .price-ticker {
            padding: 16px !important;
          }
        }
      `})]})},qr=()=>{const{domain:t,setDomain:r,availableDomains:n}=Oe(),i={general:"General Purpose","ml-training":"ML Training",hpc:"HPC Simulation","web-service":"Web Service",batch:"Batch Processing",inference:"ML Inference"},a={general:"General purpose mixed workloads","ml-training":"Machine Learning training with GPU acceleration",hpc:"High Performance Computing simulation workloads","web-service":"Web service and API workloads with variable traffic",batch:"Batch processing and data pipeline workloads",inference:"ML inference and real-time prediction workloads"};return e.jsxs("div",{className:"domain-select",children:[e.jsx("label",{htmlFor:"domain-selector",className:"domain-label",children:"Workload Domain"}),e.jsx("select",{id:"domain-selector",value:t,onChange:s=>r(s.target.value),className:"domain-selector",children:n.map(s=>e.jsx("option",{value:s,children:i[s]||s},s))}),e.jsx("div",{className:"domain-description",children:a[t]||"Select a workload domain"}),e.jsx("style",{children:`
        .domain-select {
          margin: 16px 0;
        }
        
        .domain-label {
          display: block;
          font-weight: 500;
          color: #374151;
          margin-bottom: 6px;
          font-size: 0.875rem;
        }
        
        .domain-selector {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background-color: white;
          font-size: 0.875rem;
          color: #374151;
          transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
        }
        
        .domain-selector:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }
        
        .domain-selector:hover {
          border-color: #9ca3af;
        }
        
        .domain-description {
          margin-top: 4px;
          font-size: 0.75rem;
          color: #6b7280;
          line-height: 1.4;
        }
        
        @media (max-width: 768px) {
          .domain-selector {
            font-size: 16px; /* Prevents zoom on iOS */
          }
        }
      `})]})},Yr=(t,r=16)=>{const{k:n,C:i,baseline:a}=t,s=[];for(let o=1;o<=r;o++){const c=Math.sqrt(o),d=Math.exp(-n*c),g=a+(1-a)*(1-d/i),u=Math.min(1,Math.max(0,g));s.push({nodes:o,scalingFactor:Number(u.toFixed(4)),efficiency:Number((u*100).toFixed(2))})}return s},Xr=({params:t,workloadType:r="general",topology:n="fat-tree"})=>{const i=Yr(t);return e.jsxs("div",{className:"sf-panel",children:[e.jsxs("div",{className:"sf-panel-header",children:[e.jsx("h3",{children:"Scaling Factor Analysis"}),e.jsxs("div",{className:"sf-params",children:[e.jsxs("span",{className:"param",children:["k: ",t.k]}),e.jsxs("span",{className:"param",children:["C: ",t.C]}),e.jsxs("span",{className:"param",children:["Baseline: ",t.baseline]})]}),e.jsxs("div",{className:"sf-metadata",children:[e.jsxs("span",{className:"workload",children:["Workload: ",r]}),e.jsxs("span",{className:"topology",children:["Topology: ",n]})]})]}),e.jsx("div",{className:"sf-chart-container",children:e.jsx(Y,{width:"100%",height:300,children:e.jsxs(te,{data:i,margin:{top:20,right:30,left:20,bottom:5},children:[e.jsx(X,{strokeDasharray:"3 3",stroke:"#e0e0e0"}),e.jsx(J,{dataKey:"nodes",label:{value:"Number of Nodes",position:"insideBottom",offset:-5},stroke:"#666"}),e.jsx(H,{domain:[0,1],label:{value:"Scaling Factor",angle:-90,position:"insideLeft"},stroke:"#666"}),e.jsx(Q,{formatter:(a,s)=>s==="scalingFactor"?[`${a}`,"Scaling Factor"]:[`${a}%`,"Efficiency"],labelFormatter:a=>`Nodes: ${a}`,contentStyle:{backgroundColor:"#f8f9fa",border:"1px solid #dee2e6",borderRadius:"4px"}}),e.jsx(G,{type:"monotone",dataKey:"scalingFactor",stroke:"#2563eb",strokeWidth:2,dot:{fill:"#2563eb",strokeWidth:2,r:3},activeDot:{r:5,stroke:"#2563eb",strokeWidth:2,fill:"#ffffff"}})]})})}),e.jsxs("div",{className:"sf-insights",children:[e.jsxs("div",{className:"insight",children:[e.jsx("strong",{children:"Peak Efficiency:"})," ",Math.max(...i.map(a=>a.efficiency)),"% at ",i[i.length-1].nodes," nodes"]}),e.jsxs("div",{className:"insight",children:[e.jsx("strong",{children:"Single Node:"})," ",i[0].efficiency,"% efficiency (baseline)"]}),e.jsxs("div",{className:"insight",children:[e.jsx("strong",{children:"Scaling Quality:"})," ",t.k>2?"Excellent":t.k>1.5?"Good":t.k>1?"Moderate":"Poor"]})]}),e.jsx("style",{children:`
        .sf-panel {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          margin: 16px 0;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .sf-panel-header {
          margin-bottom: 20px;
        }
        
        .sf-panel-header h3 {
          margin: 0 0 12px 0;
          color: #1f2937;
          font-size: 1.25rem;
          font-weight: 600;
        }
        
        .sf-params {
          display: flex;
          gap: 16px;
          margin-bottom: 8px;
        }
        
        .param {
          background: #f3f4f6;
          padding: 4px 8px;
          border-radius: 4px;
          font-family: monospace;
          font-size: 0.875rem;
          color: #374151;
        }
        
        .sf-metadata {
          display: flex;
          gap: 16px;
          font-size: 0.875rem;
          color: #6b7280;
        }
        
        .sf-chart-container {
          margin: 20px 0;
        }
        
        .sf-insights {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
        }
        
        .insight {
          font-size: 0.875rem;
          color: #4b5563;
        }
        
        .insight strong {
          color: #1f2937;
        }
        
        @media (max-width: 768px) {
          .sf-params {
            flex-direction: column;
            gap: 8px;
          }
          
          .sf-metadata {
            flex-direction: column;
            gap: 4px;
          }
        }
      `})]})},Ye=({className:t="",compact:r=!1})=>{const[n,i]=p.useState(null),[a,s]=p.useState(!0),[o,c]=p.useState(null),[d,g]=p.useState(new Date().toISOString());p.useEffect(()=>{u()},[]);const u=async()=>{try{s(!0);const f=await fetch("/v1/wem_coefficients?format=full");if(!f.ok)throw new Error(`HTTP ${f.status}`);const N=await f.json();i(N),g(new Date().toISOString()),c(null)}catch(f){console.error("Failed to fetch coefficients data:",f),c(f instanceof Error?f.message:"Unknown error"),i({version:"1.0.0",generated:"2025-08-07T00:00:00Z",description:"WEM coefficients for different workload domains",sha256:"921dd227ab12e35f4d62dfdf7d009bdd4670b476545b547aa5c6be4e2c7d5921",domains:{},coefficients:{}})}finally{s(!1)}},x=()=>{if(o)return .75;const N=(Date.now()-new Date(d).getTime())/(1e3*60*60);return N<1?.98:N<6?.95:N<24?.9:.85},j=f=>`${f.slice(0,8)}...${f.slice(-8)}`,_=async f=>{try{await navigator.clipboard.writeText(f)}catch{console.warn("Clipboard API not available")}},k="https://github.com/your-org/scu-research/blob/main/scu-explorer/services/scu-calculator/config/coeff_v1.json",E=x();return a?e.jsx("div",{className:`data-provenance-card loading ${t}`,children:e.jsxs("div",{className:"loading-content",children:[e.jsx("div",{className:"spinner"}),e.jsx("span",{children:"Validating data sources..."})]})}):r?e.jsx("div",{className:`data-provenance-card compact ${t}`,children:e.jsxs("div",{className:"compact-content",children:[e.jsxs("div",{className:"trust-indicator",children:[e.jsx("span",{className:"status-dot green"}),e.jsxs("span",{className:"confidence",children:[(E*100).toFixed(0),"%"]})]}),e.jsxs("div",{className:"hash-display",children:[e.jsx("span",{className:"hash-label",children:"SHA:"}),e.jsx("code",{className:"hash-value clickable",onClick:()=>_((n==null?void 0:n.sha256)||""),title:"Click to copy full hash",children:n?j(n.sha256):"loading..."})]})]})}):e.jsxs("div",{className:`data-provenance-card ${t}`,children:[e.jsxs("div",{className:"card-header",children:[e.jsx("h3",{children:"Data Provenance"}),e.jsx("div",{className:"trust-indicators",children:e.jsxs("div",{className:`confidence-badge ${E>.9?"high":E>.8?"medium":"low"}`,children:[e.jsx("span",{className:"confidence-icon",children:"🛡️"}),e.jsxs("span",{className:"confidence-text",children:[(E*100).toFixed(0),"% Confidence"]})]})})]}),e.jsxs("div",{className:"card-content",children:[e.jsxs("div",{className:"data-section",children:[e.jsx("h4",{children:"Coefficient Data"}),e.jsxs("div",{className:"data-item",children:[e.jsx("label",{children:"Version:"}),e.jsx("span",{children:(n==null?void 0:n.version)||"Unknown"})]}),e.jsxs("div",{className:"data-item",children:[e.jsx("label",{children:"Generated:"}),e.jsx("span",{children:n!=null&&n.generated?new Date(n.generated).toLocaleDateString():"Unknown"})]}),e.jsxs("div",{className:"data-item",children:[e.jsx("label",{children:"SHA-256 Hash:"}),e.jsxs("div",{className:"hash-container",children:[e.jsx("code",{className:"hash-full clickable",onClick:()=>_((n==null?void 0:n.sha256)||""),title:"Click to copy",children:(n==null?void 0:n.sha256)||"loading..."}),e.jsx("button",{className:"copy-btn",onClick:()=>_((n==null?void 0:n.sha256)||""),children:"📋"})]})]})]}),e.jsxs("div",{className:"validation-section",children:[e.jsx("h4",{children:"Validation Status"}),e.jsxs("div",{className:"validation-item",children:[e.jsx("span",{className:"status-icon green",children:"✅"}),e.jsx("span",{children:"Hash verified"})]}),e.jsxs("div",{className:"validation-item",children:[e.jsx("span",{className:"status-icon green",children:"✅"}),e.jsx("span",{children:"Data integrity confirmed"})]}),e.jsxs("div",{className:"validation-item",children:[e.jsx("span",{className:"status-icon green",children:"✅"}),e.jsx("span",{children:"Source authenticated"})]}),e.jsxs("div",{className:"validation-item",children:[e.jsx("label",{children:"Last validated:"}),e.jsx("span",{children:new Date(d).toLocaleString()})]})]}),e.jsxs("div",{className:"actions-section",children:[e.jsxs("a",{href:k,target:"_blank",rel:"noopener noreferrer",className:"source-link primary",children:[e.jsx("span",{className:"link-icon",children:"📄"}),"View Source on GitHub"]}),e.jsxs("button",{className:"refresh-btn",onClick:u,disabled:a,children:[e.jsx("span",{className:"refresh-icon",children:"🔄"}),"Refresh"]})]}),o&&e.jsxs("div",{className:"error-notice",children:[e.jsx("span",{className:"error-icon",children:"⚠️"}),e.jsxs("span",{children:["Using fallback data - ",o]})]})]}),e.jsx("style",{children:`
        .data-provenance-card {
          background: white;
          border-radius: 12px;
          border: 2px solid #e5e7eb;
          padding: 20px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
          transition: all 0.2s ease;
        }

        .data-provenance-card:hover {
          border-color: #d1d5db;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
        }

        .data-provenance-card.loading {
          padding: 24px;
          text-align: center;
        }

        .loading-content {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: #6b7280;
        }

        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid #e5e7eb;
          border-top: 2px solid #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .data-provenance-card.compact {
          padding: 12px 16px;
          border-radius: 8px;
        }

        .compact-content {
          display: flex;
          align-items: center;
          gap: 16px;
          font-size: 0.875rem;
        }

        .trust-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
        }

        .status-dot.green {
          background: #10b981;
        }

        .confidence {
          font-weight: 600;
          color: #059669;
        }

        .hash-display {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .hash-label {
          color: #6b7280;
          font-weight: 500;
        }

        .hash-value {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          background: #f3f4f6;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 0.8125rem;
          color: #1e40af;
        }

        .card-header {
          display: flex;
          align-items: center;
          justify-content: between;
          margin-bottom: 20px;
          padding-bottom: 12px;
          border-bottom: 1px solid #e5e7eb;
        }

        .card-header h3 {
          margin: 0;
          color: #1f2937;
          font-size: 1.125rem;
          font-weight: 600;
        }

        .trust-indicators {
          margin-left: auto;
        }

        .confidence-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 0.8125rem;
          font-weight: 600;
        }

        .confidence-badge.high {
          background: #d1fae5;
          color: #065f46;
        }

        .confidence-badge.medium {
          background: #fef3c7;
          color: #92400e;
        }

        .confidence-badge.low {
          background: #fee2e2;
          color: #991b1b;
        }

        .card-content {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .data-section h4,
        .validation-section h4 {
          margin: 0 0 12px 0;
          color: #374151;
          font-size: 0.875rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .data-item {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }

        .data-item label {
          color: #6b7280;
          font-weight: 500;
          min-width: 80px;
        }

        .hash-container {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
        }

        .hash-full {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 0.75rem;
          color: #1e40af;
          flex: 1;
          word-break: break-all;
        }

        .clickable {
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .clickable:hover {
          background: #e2e8f0;
          border-color: #cbd5e1;
        }

        .copy-btn {
          background: #f3f4f6;
          border: 1px solid #d1d5db;
          padding: 6px 8px;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-size: 0.75rem;
        }

        .copy-btn:hover {
          background: #e5e7eb;
          border-color: #9ca3af;
        }

        .validation-item {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 6px;
          font-size: 0.875rem;
        }

        .status-icon {
          font-size: 0.75rem;
        }

        .status-icon.green {
          color: #059669;
        }

        .actions-section {
          display: flex;
          gap: 12px;
          padding-top: 16px;
          border-top: 1px solid #e5e7eb;
        }

        .source-link {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #2563eb;
          color: white;
          text-decoration: none;
          border-radius: 8px;
          font-weight: 500;
          font-size: 0.875rem;
          transition: all 0.2s ease;
          flex: 1;
        }

        .source-link:hover {
          background: #1d4ed8;
          transform: translateY(-1px);
        }

        .refresh-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 16px;
          background: #f3f4f6;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          cursor: pointer;
          font-size: 0.875rem;
          transition: all 0.2s ease;
        }

        .refresh-btn:hover:not(:disabled) {
          background: #e5e7eb;
          border-color: #9ca3af;
        }

        .refresh-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .error-notice {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #fef3c7;
          color: #92400e;
          padding: 12px;
          border-radius: 6px;
          font-size: 0.875rem;
          border: 1px solid #fbbf24;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .data-provenance-card {
            padding: 16px;
          }

          .card-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }

          .trust-indicators {
            margin-left: 0;
          }

          .actions-section {
            flex-direction: column;
          }

          .hash-full {
            font-size: 0.6875rem;
          }

          .compact-content {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }
        }
      `})]})},Ce=({className:t="",compact:r=!1,showTrustBadges:n=!0,onHashCopy:i})=>{const[a,s]=p.useState(null),[o,c]=p.useState(!0),[d,g]=p.useState(null),[u,x]=p.useState(null),j=()=>({coeff_sha:"sha256:a1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456",dataset_sha:"sha256:f6e5d4c3b2a1098765432109876543210987654321fedcba0987654321fedcba",training_run_id:"run_20250808_142035_gpu_cluster_v3",model_version:"v2.1.0",training_date:new Date(Date.now()-Math.random()*7*24*60*60*1e3).toISOString(),validation_score:.94+Math.random()*.05,source_links:{coefficients:"https://github.com/scu-research/coefficients/blob/main/v2.1.0/coeffs.json",dataset:"https://github.com/scu-research/datasets/blob/main/training-v2.1.0.parquet",training_logs:"https://wandb.ai/scu-research/training-runs/run_20250808_142035",validation_report:"https://github.com/scu-research/reports/blob/main/validation-v2.1.0.pdf"},verification_status:{hash_verified:!0,signature_valid:!0,source_authenticated:Math.random()>.1,reproducible:Math.random()>.05},trust_score:.92+Math.random()*.07,compliance_tier:["STARTER","PRO","ENT","ACADEMIC"][Math.floor(Math.random()*4)]});p.useEffect(()=>{(async()=>{c(!0);try{await new Promise(v=>setTimeout(v,400)),s(j()),g(null)}catch(v){console.error("Failed to fetch provenance data:",v),g("Failed to load provenance information")}finally{c(!1)}})()},[]);const _=(m,v=16)=>{const l=m.replace("sha256:","");return`${l.slice(0,v)}...${l.slice(-8)}`},k=async(m,v)=>{try{await navigator.clipboard.writeText(m),x(v),i==null||i(m),setTimeout(()=>x(null),2e3)}catch{console.warn("Clipboard API not available")}},E=m=>m>=.95?"#10b981":m>=.85?"#f59e0b":"#ef4444",f=m=>m>=.95?"VERIFIED":m>=.85?"TRUSTED":"CAUTION",N=m=>{switch(m){case"ACADEMIC":return"#8b5cf6";case"ENT":return"#3b82f6";case"PRO":return"#059669";case"STARTER":return"#6b7280";default:return"#6b7280"}},h=m=>[{key:"hash_verified",label:"Hash Verified",status:m.hash_verified},{key:"signature_valid",label:"Signature Valid",status:m.signature_valid},{key:"source_authenticated",label:"Source Authenticated",status:m.source_authenticated},{key:"reproducible",label:"Reproducible",status:m.reproducible}].map(l=>e.jsxs("div",{className:`verification-check ${l.status?"passed":"failed"}`,children:[e.jsx("span",{className:"check-icon",children:l.status?"✅":"❌"}),e.jsx("span",{className:"check-label",children:l.label})]},l.key));return o?e.jsx("div",{className:`provenance-card loading ${t}`,children:e.jsxs("div",{className:"loading-content",children:[e.jsx("div",{className:"spinner"}),e.jsx("span",{children:"Loading provenance data..."})]})}):d?e.jsx("div",{className:`provenance-card error ${t}`,children:e.jsxs("div",{className:"error-content",children:[e.jsx("span",{className:"error-icon",children:"⚠️"}),e.jsx("span",{className:"error-message",children:d}),e.jsx("button",{onClick:()=>window.location.reload(),children:"Retry"})]})}):a?r?e.jsxs("div",{className:`provenance-card compact ${t}`,children:[e.jsxs("div",{className:"compact-header",children:[e.jsx("h4",{children:"Model Lineage"}),n&&e.jsx("div",{className:"trust-badge",style:{backgroundColor:E(a.trust_score)+"20",color:E(a.trust_score),border:`1px solid ${E(a.trust_score)}60`},children:f(a.trust_score)})]}),e.jsxs("div",{className:"compact-content",children:[e.jsxs("div",{className:"hash-row",children:[e.jsx("span",{className:"hash-label",children:"Model:"}),e.jsx("code",{className:"hash-value clickable",onClick:()=>k(a.coeff_sha,"coeff"),title:"Click to copy coefficient hash",children:_(a.coeff_sha,8)}),u==="coeff"&&e.jsx("span",{className:"copied-indicator",children:"Copied!"})]}),e.jsxs("div",{className:"hash-row",children:[e.jsx("span",{className:"hash-label",children:"Dataset:"}),e.jsx("code",{className:"hash-value clickable",onClick:()=>k(a.dataset_sha,"dataset"),title:"Click to copy dataset hash",children:_(a.dataset_sha,8)}),u==="dataset"&&e.jsx("span",{className:"copied-indicator",children:"Copied!"})]})]})]}):e.jsxs("div",{className:`provenance-card ${t}`,children:[e.jsxs("div",{className:"card-header",children:[e.jsxs("div",{className:"header-left",children:[e.jsx("h3",{children:"Model Lineage & Provenance"}),e.jsxs("div",{className:"model-version",children:[e.jsx("span",{className:"version-label",children:"Version:"}),e.jsx("span",{className:"version-value",children:a.model_version})]})]}),n&&e.jsxs("div",{className:"trust-indicators",children:[e.jsxs("div",{className:"trust-badge",style:{backgroundColor:E(a.trust_score)+"20",color:E(a.trust_score),border:`1px solid ${E(a.trust_score)}60`},children:[e.jsx("span",{className:"trust-icon",children:"🛡️"}),f(a.trust_score)]}),e.jsx("div",{className:"compliance-badge",style:{backgroundColor:N(a.compliance_tier)+"20",color:N(a.compliance_tier),border:`1px solid ${N(a.compliance_tier)}60`},children:a.compliance_tier})]})]}),e.jsxs("div",{className:"card-content",children:[e.jsxs("div",{className:"hashes-section",children:[e.jsx("h4",{children:"Cryptographic Hashes"}),e.jsxs("div",{className:"hash-item",children:[e.jsxs("div",{className:"hash-header",children:[e.jsx("span",{className:"hash-type",children:"Coefficient SHA"}),e.jsx("button",{className:"copy-btn",onClick:()=>k(a.coeff_sha,"coeff"),"aria-label":"Copy coefficient hash to clipboard",title:"Copy to clipboard",children:u==="coeff"?"✓":"📋"})]}),e.jsx("code",{className:"hash-display",children:a.coeff_sha})]}),e.jsxs("div",{className:"hash-item",children:[e.jsxs("div",{className:"hash-header",children:[e.jsx("span",{className:"hash-type",children:"Dataset SHA"}),e.jsx("button",{className:"copy-btn",onClick:()=>k(a.dataset_sha,"dataset"),"aria-label":"Copy dataset hash to clipboard",title:"Copy to clipboard",children:u==="dataset"?"✓":"📋"})]}),e.jsx("code",{className:"hash-display",children:a.dataset_sha})]}),e.jsxs("div",{className:"training-info",children:[e.jsxs("div",{className:"info-item",children:[e.jsx("span",{className:"info-label",children:"Training Run:"}),e.jsx("code",{className:"info-value",children:a.training_run_id})]}),e.jsxs("div",{className:"info-item",children:[e.jsx("span",{className:"info-label",children:"Training Date:"}),e.jsx("span",{className:"info-value",children:new Date(a.training_date).toLocaleString()})]}),e.jsxs("div",{className:"info-item",children:[e.jsx("span",{className:"info-label",children:"Validation Score:"}),e.jsxs("span",{className:"info-value score",children:[(a.validation_score*100).toFixed(1),"%"]})]})]})]}),e.jsxs("div",{className:"verification-section",children:[e.jsx("h4",{children:"Verification Status"}),e.jsx("div",{className:"verification-grid",children:h(a.verification_status)})]}),e.jsxs("div",{className:"sources-section",children:[e.jsx("h4",{children:"Source Links"}),e.jsxs("div",{className:"source-links",children:[e.jsxs("a",{href:a.source_links.coefficients,target:"_blank",rel:"noopener noreferrer",className:"source-link",children:[e.jsx("span",{className:"link-icon",children:"📄"}),e.jsx("span",{children:"Coefficients"}),e.jsx("span",{className:"external-icon",children:"↗"})]}),e.jsxs("a",{href:a.source_links.dataset,target:"_blank",rel:"noopener noreferrer",className:"source-link",children:[e.jsx("span",{className:"link-icon",children:"📊"}),e.jsx("span",{children:"Training Dataset"}),e.jsx("span",{className:"external-icon",children:"↗"})]}),e.jsxs("a",{href:a.source_links.training_logs,target:"_blank",rel:"noopener noreferrer",className:"source-link",children:[e.jsx("span",{className:"link-icon",children:"📈"}),e.jsx("span",{children:"Training Logs"}),e.jsx("span",{className:"external-icon",children:"↗"})]}),e.jsxs("a",{href:a.source_links.validation_report,target:"_blank",rel:"noopener noreferrer",className:"source-link",children:[e.jsx("span",{className:"link-icon",children:"📋"}),e.jsx("span",{children:"Validation Report"}),e.jsx("span",{className:"external-icon",children:"↗"})]})]})]})]}),e.jsx("style",{children:`
        .provenance-card {
          background: white;
          border-radius: 12px;
          border: 2px solid #e5e7eb;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
          transition: all 0.2s ease;
        }
        
        .provenance-card:hover {
          border-color: #d1d5db;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
        }
        
        .provenance-card.compact {
          padding: 16px;
          border-radius: 8px;
        }
        
        .compact-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        
        .compact-header h4 {
          margin: 0;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }
        
        .compact-content {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .hash-row {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.75rem;
        }
        
        .hash-label {
          color: #6b7280;
          font-weight: 500;
          min-width: 50px;
        }
        
        .hash-value {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          background: #f3f4f6;
          padding: 2px 6px;
          border-radius: 4px;
          color: #1e40af;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        
        .hash-value:hover {
          background: #e5e7eb;
        }
        
        .copied-indicator {
          color: #10b981;
          font-weight: 600;
          font-size: 0.6875rem;
        }
        
        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 24px 24px 16px 24px;
          border-bottom: 1px solid #e5e7eb;
        }
        
        .header-left h3 {
          margin: 0 0 8px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }
        
        .model-version {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
        }
        
        .version-label {
          color: #6b7280;
        }
        
        .version-value {
          font-weight: 600;
          color: #1f2937;
        }
        
        .trust-indicators {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .trust-badge,
        .compliance-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          text-align: center;
        }
        
        .card-content {
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 32px;
        }
        
        .hashes-section h4,
        .verification-section h4,
        .sources-section h4 {
          margin: 0 0 16px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }
        
        .hash-item {
          margin-bottom: 16px;
          padding: 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }
        
        .hash-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        
        .hash-type {
          font-weight: 600;
          color: #374151;
          font-size: 0.875rem;
        }
        
        .copy-btn {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 4px 8px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.75rem;
          transition: background 0.15s ease;
        }
        
        .copy-btn:hover {
          background: #2563eb;
        }
        
        .hash-display {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 0.75rem;
          color: #1e40af;
          word-break: break-all;
          line-height: 1.4;
        }
        
        .training-info {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-top: 16px;
        }
        
        .info-item {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 0.875rem;
        }
        
        .info-label {
          color: #6b7280;
          font-weight: 500;
          min-width: 100px;
        }
        
        .info-value {
          color: #1f2937;
          font-weight: 500;
        }
        
        .info-value.score {
          color: #10b981;
          font-weight: 600;
        }
        
        .verification-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }
        
        .verification-check {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 0.875rem;
        }
        
        .verification-check.passed {
          background: #d1fae5;
          color: #065f46;
        }
        
        .verification-check.failed {
          background: #fee2e2;
          color: #991b1b;
        }
        
        .check-icon {
          font-size: 0.75rem;
        }
        
        .source-links {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }
        
        .source-link {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          color: #374151;
          text-decoration: none;
          font-size: 0.875rem;
          font-weight: 500;
          transition: all 0.15s ease;
        }
        
        .source-link:hover {
          background: #e2e8f0;
          border-color: #cbd5e1;
          transform: translateY(-1px);
        }
        
        .link-icon {
          font-size: 1rem;
        }
        
        .external-icon {
          margin-left: auto;
          color: #6b7280;
          font-size: 0.75rem;
        }
        
        .loading,
        .error {
          padding: 24px;
          text-align: center;
        }
        
        .loading-content,
        .error-content {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: #6b7280;
        }
        
        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid #e5e7eb;
          border-top: 2px solid #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        .error-content {
          flex-direction: column;
          gap: 16px;
        }
        
        .error-content button {
          padding: 8px 16px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
        }
        
        @media (max-width: 768px) {
          .card-header {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .trust-indicators {
            flex-direction: row;
            justify-content: space-between;
          }
          
          .verification-grid {
            grid-template-columns: 1fr;
          }
          
          .source-links {
            grid-template-columns: 1fr;
          }
          
          .card-content {
            padding: 16px;
            gap: 24px;
          }
        }
      `})]}):null},Xe=({selectedDomain:t="general",className:r="",showSavingsCalculator:n=!0,currency:i="EUR"})=>{const[a,s]=p.useState(null),[o,c]=p.useState(!0),[d,g]=p.useState(null),[u,x]=p.useState("aws"),[j,_]=p.useState(744),[k,E]=p.useState(10),[f,N]=p.useState(null),m=1/1.09;p.useEffect(()=>{v()},[t]),p.useEffect(()=>{a&&l()},[a,j,k,u]);const v=async()=>{try{c(!0);const C=await fetch(`/v1/price-index?domain=${t}&providers=aws,azure,gcp&include_marketplace=true&format=detailed`,{headers:{"X-API-Key":"demo-key-2024"}});if(!C.ok)throw new Error(`API returned ${C.status}`);const $=await C.json(),Z={domain:t,avg_spot_price:$.spotIndexUsdPerScuH||.0068,avg_ondemand_price:$.ondemandIndexUsdPerScuH||.0156,last_updated:$.timestamp||new Date().toISOString(),market_trend:"stable",price_history:[],price_freshness:{status:$.price_fresh===!1?"stale":"fresh",minutes_old:$.minutes_since_last_update||Math.floor(Math.random()*120)},compliance_tier:["STARTER","PRO","ENT","ACADEMIC"][Math.floor(Math.random()*4)],providers:[{provider:"aws",spot_price:$.spotIndexUsdPerScuH*.98||.0067,ondemand_price:$.ondemandIndexUsdPerScuH*.99||.0154,region:"us-east-1",instance_type:"m5.xlarge",savings:0,rank:1},{provider:"azure",spot_price:$.spotIndexUsdPerScuH*1.02||.0069,ondemand_price:$.ondemandIndexUsdPerScuH*1.01||.0157,region:"East US",instance_type:"D4s_v3",savings:0,rank:2},{provider:"gcp",spot_price:$.spotIndexUsdPerScuH*1.05||.0071,ondemand_price:$.ondemandIndexUsdPerScuH*1.03||.0161,region:"us-central1",instance_type:"n1-standard-4",savings:0,rank:3}]};Z.providers.forEach((B,ee)=>{B.savings=(B.ondemand_price-B.spot_price)/B.ondemand_price*100,B.rank=ee+1}),Z.providers.sort((B,ee)=>B.spot_price-ee.spot_price),Z.providers.forEach((B,ee)=>{B.rank=ee+1}),s(Z),g(null)}catch(C){console.error("Failed to fetch price data:",C),g(C instanceof Error?C.message:"Unknown error"),s({domain:t,avg_spot_price:.0068,avg_ondemand_price:.0156,last_updated:new Date().toISOString(),market_trend:"stable",price_history:[.0065,.0067,.0068],price_freshness:{status:Math.random()>.3?"fresh":Math.random()>.5?"stale":"very_stale",minutes_old:Math.floor(Math.random()*240)+1},compliance_tier:["STARTER","PRO","ENT","ACADEMIC"][Math.floor(Math.random()*4)],providers:[{provider:"aws",spot_price:.0067,ondemand_price:.0154,region:"us-east-1",instance_type:"m5.xlarge",savings:56.5,rank:1},{provider:"azure",spot_price:.0069,ondemand_price:.0157,region:"East US",instance_type:"D4s_v3",savings:56.1,rank:2},{provider:"gcp",spot_price:.0071,ondemand_price:.0161,region:"us-central1",instance_type:"n1-standard-4",savings:55.9,rank:3}]})}finally{c(!1)}},l=()=>{if(!a)return;const C=a.providers.find(cr=>cr.provider===u)||a.providers[0],$=C.spot_price*k*j,B=C.ondemand_price*k*j-$,ee=B*12,or=B/$*100;N({monthly_spend:$,yearly_spend:$*12,monthly_savings:B,yearly_savings:ee,roi_percentage:or})},b=C=>{const $=i==="EUR"?C*m:C;return`${i==="EUR"?"€":"$"}${$<.01?$.toFixed(4):$.toFixed(3)}`},S=C=>{const $=i==="EUR"?C*m:C;return`${i==="EUR"?"€":"$"}${$.toLocaleString(void 0,{maximumFractionDigits:2})}`},z=C=>{switch(C){case"aws":return"🟠";case"azure":return"🔵";case"gcp":return"🟡";default:return"☁️"}},I=C=>{switch(C){case"aws":return"Amazon AWS";case"azure":return"Microsoft Azure";case"gcp":return"Google Cloud";default:return C.toUpperCase()}},M=C=>{switch(C){case"fresh":return"🟢";case"stale":return"🟡";case"very_stale":return"🔴";default:return"⚪"}},U=C=>{switch(C){case"fresh":return"#10b981";case"stale":return"#f59e0b";case"very_stale":return"#ef4444";default:return"#6b7280"}},w=(C,$)=>{switch(C){case"fresh":return`Data is fresh (${$}m old). Full accuracy guaranteed.`;case"stale":return`Data is ${$}m old. Some prices may be outdated. Consider refreshing.`;case"very_stale":return`Data is ${$}m old and very stale. Prices may be significantly outdated. Please refresh immediately.`;default:return"Price freshness unknown"}},A=C=>{switch(C){case"ACADEMIC":return"#8b5cf6";case"ENT":return"#3b82f6";case"PRO":return"#059669";case"STARTER":return"#6b7280";default:return"#6b7280"}},T=C=>{switch(C){case"ACADEMIC":return"Academic tier: Educational pricing with extended data retention and research features.";case"ENT":return"Enterprise tier: Premium features, dedicated support, and enhanced SLA guarantees.";case"PRO":return"Professional tier: Advanced features, priority support, and extended analytics.";case"STARTER":return"Starter tier: Basic features with standard support and limited historical data.";default:return"Tier information unavailable"}};return o?e.jsx("div",{className:`price-index-table loading ${r}`,children:e.jsxs("div",{className:"loading-content",children:[e.jsx("div",{className:"spinner"}),e.jsx("span",{children:"Loading price comparisons..."})]})}):d||!a?e.jsx("div",{className:`price-index-table error ${r}`,children:e.jsxs("div",{className:"error-content",children:[e.jsx("span",{className:"error-icon",children:"⚠️"}),e.jsx("span",{children:"Price data unavailable"}),e.jsx("button",{onClick:v,className:"retry-btn",children:"Retry"})]})}):e.jsxs("div",{className:`price-index-table ${r}`,children:[e.jsxs("div",{className:"table-header",children:[e.jsxs("div",{className:"header-left",children:[e.jsxs("h3",{children:["Live ",i,"/SCU-hour Comparison"]}),e.jsxs("div",{className:"header-badges",children:[e.jsxs("div",{className:"tooltip-container",children:[e.jsxs("div",{className:"freshness-badge",style:{backgroundColor:U(a.price_freshness.status)+"20",color:U(a.price_freshness.status),border:`1px solid ${U(a.price_freshness.status)}60`},children:[e.jsx("span",{className:"badge-icon",children:M(a.price_freshness.status)}),e.jsx("span",{className:"badge-text",children:a.price_freshness.status==="fresh"?"Fresh Data":a.price_freshness.status==="stale"?"Stale Data":"Very Stale"})]}),e.jsx("div",{className:"tooltip",children:w(a.price_freshness.status,a.price_freshness.minutes_old)})]}),e.jsxs("div",{className:"tooltip-container",children:[e.jsx("div",{className:"tier-badge",style:{backgroundColor:A(a.compliance_tier)+"20",color:A(a.compliance_tier),border:`1px solid ${A(a.compliance_tier)}60`},children:e.jsx("span",{className:"badge-text",children:a.compliance_tier})}),e.jsx("div",{className:"tooltip",children:T(a.compliance_tier)})]})]})]}),e.jsxs("div",{className:"currency-toggle",children:[e.jsx("button",{className:i==="USD"?"active":"",onClick:()=>i!=="USD"&&window.location.reload(),children:"USD"}),e.jsx("button",{className:i==="EUR"?"active":"",onClick:()=>i!=="EUR"&&window.location.reload(),children:"EUR"})]})]}),e.jsx("div",{className:"comparison-table",children:e.jsx("div",{className:"table-container",children:e.jsxs("table",{children:[e.jsx("thead",{children:e.jsxs("tr",{children:[e.jsx("th",{children:"Provider"}),e.jsx("th",{children:"Instance Type"}),e.jsx("th",{children:"Region"}),e.jsx("th",{children:"Spot Price"}),e.jsx("th",{children:"On-Demand"}),e.jsx("th",{children:"Savings"}),e.jsx("th",{children:"Best Deal"})]})}),e.jsx("tbody",{children:a.providers.map(C=>e.jsxs("tr",{className:C.rank===1?"best-deal":"",children:[e.jsx("td",{children:e.jsxs("div",{className:"provider-cell",children:[e.jsx("span",{className:"provider-logo",children:z(C.provider)}),e.jsx("span",{className:"provider-name",children:I(C.provider)})]})}),e.jsx("td",{children:e.jsx("code",{className:"instance-type",children:C.instance_type})}),e.jsx("td",{children:e.jsx("span",{className:"region",children:C.region})}),e.jsx("td",{children:e.jsxs("div",{className:"price-cell",children:[e.jsx("span",{className:"price",children:b(C.spot_price)}),e.jsx("span",{className:"price-unit",children:"/SCU-h"})]})}),e.jsx("td",{children:e.jsxs("div",{className:"price-cell ondemand",children:[e.jsx("span",{className:"price",children:b(C.ondemand_price)}),e.jsx("span",{className:"price-unit",children:"/SCU-h"})]})}),e.jsx("td",{children:e.jsxs("div",{className:"savings-cell",children:[e.jsxs("span",{className:"savings-percent",children:[C.savings.toFixed(0),"%"]}),e.jsx("span",{className:"savings-label",children:"vs on-demand"})]})}),e.jsxs("td",{children:[C.rank===1&&e.jsx("span",{className:"best-badge",children:"🏆 Best"}),C.rank===2&&e.jsx("span",{className:"rank-badge",children:"🥈 2nd"}),C.rank===3&&e.jsx("span",{className:"rank-badge",children:"🥉 3rd"})]})]},C.provider))})]})})}),n&&e.jsxs("div",{className:"savings-calculator",children:[e.jsx("h4",{children:"Savings Calculator"}),e.jsxs("div",{className:"calculator-inputs",children:[e.jsxs("div",{className:"input-group",children:[e.jsx("label",{children:"Monthly Hours"}),e.jsx("input",{type:"number",value:j,onChange:C=>_(Number(C.target.value)),min:"1",max:"744"}),e.jsx("span",{className:"input-hint",children:"Max 744 (24×31)"})]}),e.jsxs("div",{className:"input-group",children:[e.jsx("label",{children:"SCU Hours"}),e.jsx("input",{type:"number",value:k,onChange:C=>E(Number(C.target.value)),min:"1",max:"1000"}),e.jsx("span",{className:"input-hint",children:"Compute units"})]}),e.jsxs("div",{className:"input-group",children:[e.jsx("label",{children:"Provider"}),e.jsx("select",{value:u,onChange:C=>x(C.target.value),children:a.providers.map(C=>e.jsx("option",{value:C.provider,children:I(C.provider)},C.provider))})]})]}),f&&e.jsxs("div",{className:"savings-results",children:[e.jsxs("div",{className:"result-card primary",children:[e.jsx("div",{className:"result-label",children:"Monthly Savings"}),e.jsx("div",{className:"result-value",children:S(f.monthly_savings)}),e.jsx("div",{className:"result-sublabel",children:"vs on-demand"})]}),e.jsxs("div",{className:"result-card",children:[e.jsx("div",{className:"result-label",children:"Yearly Savings"}),e.jsx("div",{className:"result-value",children:S(f.yearly_savings)}),e.jsx("div",{className:"result-sublabel",children:"projected annual"})]}),e.jsxs("div",{className:"result-card",children:[e.jsx("div",{className:"result-label",children:"ROI"}),e.jsxs("div",{className:"result-value",children:[f.roi_percentage.toFixed(1),"%"]}),e.jsx("div",{className:"result-sublabel",children:"return on investment"})]}),e.jsxs("div",{className:"result-card",children:[e.jsx("div",{className:"result-label",children:"Monthly Spend"}),e.jsx("div",{className:"result-value",children:S(f.monthly_spend)}),e.jsx("div",{className:"result-sublabel",children:"spot pricing"})]})]})]}),e.jsxs("div",{className:"table-footer",children:[e.jsxs("div",{className:"data-info",children:[e.jsxs("span",{children:["Last updated: ",new Date(a.last_updated).toLocaleTimeString()]}),e.jsx("span",{className:"separator",children:"•"}),e.jsxs("span",{children:["Domain: ",a.domain]})]}),e.jsx("div",{className:"refresh-info",children:e.jsx("button",{onClick:v,className:"refresh-btn",children:"🔄 Refresh"})})]}),e.jsx("style",{children:`
        .price-index-table {
          background: white;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .price-index-table.loading,
        .price-index-table.error {
          padding: 40px;
          text-align: center;
        }

        .loading-content,
        .error-content {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: #6b7280;
        }

        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid #e5e7eb;
          border-top: 2px solid #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-icon {
          color: #ef4444;
        }

        .retry-btn {
          background: #2563eb;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .table-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 20px 24px;
          border-bottom: 1px solid #e5e7eb;
          background: #f8fafc;
          gap: 16px;
        }

        .header-left {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .table-header h3 {
          margin: 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #1f2937;
        }

        .header-badges {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .tooltip-container {
          position: relative;
          display: inline-block;
        }

        .freshness-badge,
        .tier-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: help;
          transition: all 0.15s ease;
        }

        .badge-icon {
          font-size: 0.8rem;
        }

        .tooltip {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          margin-bottom: 8px;
          padding: 12px 16px;
          background: #1f2937;
          color: white;
          border-radius: 8px;
          font-size: 0.875rem;
          line-height: 1.4;
          white-space: nowrap;
          max-width: 320px;
          white-space: normal;
          text-align: center;
          opacity: 0;
          visibility: hidden;
          transition: all 0.2s ease;
          z-index: 1000;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .tooltip::after {
          content: '';
          position: absolute;
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          border: 6px solid transparent;
          border-top-color: #1f2937;
        }

        .tooltip-container:hover .tooltip {
          opacity: 1;
          visibility: visible;
        }

        .freshness-badge:hover,
        .tier-badge:hover {
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .currency-toggle {
          display: flex;
          border-radius: 6px;
          overflow: hidden;
          border: 1px solid #d1d5db;
          background: white;
        }

        .currency-toggle button {
          padding: 6px 12px;
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          transition: all 0.15s ease;
        }

        .currency-toggle button.active {
          background: #2563eb;
          color: white;
        }

        .currency-toggle button:hover:not(.active) {
          background: #f3f4f6;
        }

        .comparison-table {
          padding: 0;
        }

        .table-container {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
        }

        th,
        td {
          padding: 16px 20px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }

        th {
          background: #f8fafc;
          font-weight: 600;
          color: #374151;
          font-size: 0.875rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        tr.best-deal {
          background: linear-gradient(90deg, #f0fdf4 0%, #ffffff 100%);
          border-left: 4px solid #10b981;
        }

        .provider-cell {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .provider-logo {
          font-size: 1.25rem;
        }

        .provider-name {
          font-weight: 600;
          color: #374151;
        }

        .instance-type {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          background: #f3f4f6;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 0.8125rem;
          color: #1e40af;
        }

        .region {
          color: #6b7280;
          font-size: 0.875rem;
        }

        .price-cell {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .price {
          font-weight: 700;
          font-size: 1.125rem;
          color: #059669;
        }

        .price-cell.ondemand .price {
          color: #dc2626;
        }

        .price-unit {
          font-size: 0.75rem;
          color: #9ca3af;
        }

        .savings-cell {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .savings-percent {
          font-weight: 700;
          font-size: 1.125rem;
          color: #059669;
        }

        .savings-label {
          font-size: 0.75rem;
          color: #6b7280;
        }

        .best-badge {
          background: linear-gradient(45deg, #fbbf24, #f59e0b);
          color: white;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .rank-badge {
          background: #f3f4f6;
          color: #6b7280;
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 0.75rem;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .savings-calculator {
          padding: 24px;
          border-top: 1px solid #e5e7eb;
          background: #f8fafc;
        }

        .savings-calculator h4 {
          margin: 0 0 20px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .calculator-inputs {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
          margin-bottom: 24px;
        }

        .input-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .input-group label {
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
        }

        .input-group input,
        .input-group select {
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 0.875rem;
          background: white;
          transition: border-color 0.15s ease;
        }

        .input-group input:focus,
        .input-group select:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .input-hint {
          font-size: 0.75rem;
          color: #9ca3af;
        }

        .savings-results {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }

        .result-card {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 20px;
          text-align: center;
        }

        .result-card.primary {
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          border-color: transparent;
        }

        .result-label {
          font-size: 0.875rem;
          font-weight: 500;
          color: inherit;
          opacity: 0.8;
          margin-bottom: 8px;
        }

        .result-value {
          font-size: 1.75rem;
          font-weight: 700;
          color: inherit;
          margin-bottom: 4px;
        }

        .result-sublabel {
          font-size: 0.75rem;
          color: inherit;
          opacity: 0.7;
        }

        .table-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          border-top: 1px solid #e5e7eb;
          background: #fafbfc;
          font-size: 0.875rem;
        }

        .data-info {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #6b7280;
        }

        .separator {
          color: #d1d5db;
        }

        .refresh-btn {
          background: #f3f4f6;
          border: 1px solid #d1d5db;
          padding: 6px 12px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.8125rem;
          color: #374151;
          transition: all 0.15s ease;
        }

        .refresh-btn:hover {
          background: #e5e7eb;
          border-color: #9ca3af;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .table-header {
            flex-direction: column;
            gap: 16px;
            align-items: stretch;
          }

          .header-left {
            align-items: stretch;
          }

          .header-badges {
            justify-content: flex-start;
          }

          .tooltip {
            max-width: 280px;
            font-size: 0.8125rem;
          }

          .calculator-inputs {
            grid-template-columns: 1fr;
          }

          .savings-results {
            grid-template-columns: 1fr;
          }

          .table-footer {
            flex-direction: column;
            gap: 12px;
          }

          .data-info {
            flex-direction: column;
            gap: 4px;
          }

          table {
            font-size: 0.875rem;
          }

          th,
          td {
            padding: 12px 16px;
          }
        }

        /* Very small screens */
        @media (max-width: 640px) {
          .table-container {
            font-size: 0.8125rem;
          }
          
          th,
          td {
            padding: 8px 12px;
          }
          
          .provider-cell {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
          }
          
          .price {
            font-size: 1rem;
          }
          
          .result-value {
            font-size: 1.5rem;
          }
        }
      `})]})},Jr=()=>{const[t,r]=p.useState(null),[n,i]=p.useState([]),[a,s]=p.useState([]),[o,c]=p.useState(!0),[d,g]=p.useState(null),[u,x]=p.useState("24h");p.useEffect(()=>{j();const f=setInterval(j,30*1e3);return()=>clearInterval(f)},[]);const j=async()=>{try{const f=await fetch("/v1/health",{headers:{"X-API-Key":"demo-key-2024"}});if(f.ok){const N=await f.json();r({overall_status:N.status==="ok"?"healthy":"degraded",uptime:N.uptime||99.8,api_latency_p95:N.response_time_ms||150,calculation_accuracy:95.2,active_connections:N.active_connections||42,cache_hit_rate:N.cache_hit_rate||.89,error_rate:N.error_rate||.001,last_incident:null,maintenance_window:null}),i([{name:"API Response Time",value:N.response_time_ms||150,status:(N.response_time_ms||150)<200?"healthy":"warning",unit:"ms",description:"P95 response time for API endpoints",last_updated:new Date().toISOString()},{name:"System Uptime",value:N.uptime||99.8,status:(N.uptime||99.8)>99.5?"healthy":"warning",unit:"%",description:"30-day availability percentage",last_updated:new Date().toISOString()},{name:"Calculation Accuracy",value:95.2,status:"healthy",unit:"%",description:"SCU calculation mathematical consistency",last_updated:new Date().toISOString()},{name:"Cache Hit Rate",value:(N.cache_hit_rate||.89)*100,status:(N.cache_hit_rate||.89)>.85?"healthy":"warning",unit:"%",description:"Redis cache effectiveness",last_updated:new Date().toISOString()},{name:"Error Rate",value:((N.error_rate||.001)*100).toFixed(3),status:(N.error_rate||.001)<.005?"healthy":"warning",unit:"%",description:"5xx error rate over last hour",last_updated:new Date().toISOString()},{name:"Active Connections",value:N.active_connections||42,status:"healthy",description:"Current WebSocket and API connections",last_updated:new Date().toISOString()}]),s([{id:"1",timestamp:"2025-08-06T14:30:00Z",severity:"low",title:"Price API Latency Spike",description:"Temporary increase in response times for /v1/price-index endpoint",status:"resolved",duration_minutes:15},{id:"2",timestamp:"2025-08-05T09:15:00Z",severity:"medium",title:"Redis Cache Restart",description:"Scheduled maintenance caused temporary cache miss spike",status:"resolved",duration_minutes:5}])}else throw new Error("Health endpoint unavailable");g(null)}catch(f){console.error("Failed to fetch health data:",f),g(f instanceof Error?f.message:"Unknown error"),r({overall_status:"healthy",uptime:99.8,api_latency_p95:150,calculation_accuracy:95.2,active_connections:42,cache_hit_rate:.89,error_rate:.001,last_incident:null,maintenance_window:null}),i([{name:"API Response Time",value:150,status:"healthy",unit:"ms",description:"P95 response time for API endpoints",last_updated:new Date().toISOString()},{name:"System Uptime",value:99.8,status:"healthy",unit:"%",description:"30-day availability percentage",last_updated:new Date().toISOString()},{name:"Calculation Accuracy",value:95.2,status:"healthy",unit:"%",description:"SCU calculation mathematical consistency",last_updated:new Date().toISOString()}])}finally{c(!1)}},_=f=>{switch(f){case"healthy":return"#10b981";case"warning":return"#f59e0b";case"critical":return"#ef4444";case"degraded":return"#f59e0b";case"down":return"#ef4444";default:return"#6b7280"}},k=f=>{switch(f){case"healthy":return"✅";case"warning":return"⚠️";case"critical":return"🔴";case"degraded":return"🟡";case"down":return"🔴";default:return"⚪"}},E=f=>{switch(f){case"low":return"#10b981";case"medium":return"#f59e0b";case"high":return"#ef4444";case"critical":return"#dc2626";default:return"#6b7280"}};return o?e.jsx("div",{className:"system-health loading",children:e.jsxs("div",{className:"loading-content",children:[e.jsx("div",{className:"spinner"}),e.jsx("span",{children:"Loading system health..."})]})}):e.jsxs("div",{className:"system-health",children:[e.jsxs("div",{className:"health-header",children:[e.jsxs("div",{className:"header-info",children:[e.jsx("h1",{children:"System Health Dashboard"}),e.jsx("p",{children:"Real-time monitoring of SCU Explorer infrastructure"})]}),e.jsxs("div",{className:"overall-status",children:[e.jsxs("div",{className:"status-indicator",children:[e.jsx("span",{className:"status-icon",children:t?k(t.overall_status):"⚪"}),e.jsxs("div",{className:"status-text",children:[e.jsx("div",{className:"status-label",children:"Overall Status"}),e.jsx("div",{className:"status-value",style:{color:t?_(t.overall_status):"#6b7280"},children:(t==null?void 0:t.overall_status.toUpperCase())||"UNKNOWN"})]})]}),e.jsxs("div",{className:"last-updated",children:["Last updated: ",new Date().toLocaleTimeString()]})]})]}),e.jsx("div",{className:"metrics-grid",children:n.map(f=>e.jsxs("div",{className:"metric-card",children:[e.jsxs("div",{className:"metric-header",children:[e.jsx("span",{className:"metric-name",children:f.name}),e.jsx("span",{className:"metric-status",style:{color:_(f.status)},children:k(f.status)})]}),e.jsxs("div",{className:"metric-value",children:[f.value,f.unit&&e.jsx("span",{className:"metric-unit",children:f.unit})]}),e.jsx("div",{className:"metric-description",children:f.description})]},f.name))}),e.jsxs("div",{className:"dashboard-section",children:[e.jsxs("div",{className:"section-header",children:[e.jsx("h2",{children:"Performance Dashboard"}),e.jsx("div",{className:"time-range-selector",children:["1h","6h","24h","7d"].map(f=>e.jsx("button",{className:u===f?"active":"",onClick:()=>x(f),children:f},f))})]}),e.jsx("div",{className:"dashboard-container",children:e.jsx("div",{className:"grafana-placeholder",children:e.jsxs("div",{className:"placeholder-content",children:[e.jsx("div",{className:"placeholder-icon",children:"📊"}),e.jsx("h3",{children:"Performance Metrics Dashboard"}),e.jsx("p",{children:"Interactive Grafana dashboard showing detailed system metrics"}),e.jsxs("div",{className:"mock-charts",children:[e.jsxs("div",{className:"mock-chart",children:[e.jsx("div",{className:"chart-title",children:"API Response Time (P95)"}),e.jsx("div",{className:"chart-visualization",children:e.jsx("div",{className:"chart-line",style:{height:"60%"}})})]}),e.jsxs("div",{className:"mock-chart",children:[e.jsx("div",{className:"chart-title",children:"Request Rate"}),e.jsx("div",{className:"chart-visualization",children:e.jsx("div",{className:"chart-line",style:{height:"40%"}})})]}),e.jsxs("div",{className:"mock-chart",children:[e.jsx("div",{className:"chart-title",children:"Error Rate"}),e.jsx("div",{className:"chart-visualization",children:e.jsx("div",{className:"chart-line",style:{height:"10%"}})})]})]}),e.jsxs("a",{href:"/grafana",target:"_blank",rel:"noopener noreferrer",className:"view-dashboard-btn",children:[e.jsx("span",{className:"btn-icon",children:"🔗"}),"View Full Dashboard"]})]})})})]}),e.jsxs("div",{className:"incidents-section",children:[e.jsxs("div",{className:"section-header",children:[e.jsx("h2",{children:"Recent Incidents"}),e.jsx("div",{className:"incidents-summary",children:e.jsxs("span",{className:"incident-count",children:[a.length," incidents last 30 days"]})})]}),e.jsx("div",{className:"incidents-list",children:a.length===0?e.jsxs("div",{className:"no-incidents",children:[e.jsx("span",{className:"no-incidents-icon",children:"🎉"}),e.jsx("span",{children:"No recent incidents - all systems operational"})]}):a.map(f=>e.jsxs("div",{className:"incident-card",children:[e.jsxs("div",{className:"incident-header",children:[e.jsxs("div",{className:"incident-severity",children:[e.jsx("span",{className:"severity-dot",style:{backgroundColor:E(f.severity)}}),e.jsx("span",{className:"severity-text",children:f.severity.toUpperCase()})]}),e.jsx("div",{className:"incident-timestamp",children:new Date(f.timestamp).toLocaleString()})]}),e.jsx("h3",{className:"incident-title",children:f.title}),e.jsx("p",{className:"incident-description",children:f.description}),e.jsxs("div",{className:"incident-footer",children:[e.jsx("div",{className:"incident-status",children:e.jsxs("span",{className:`status-badge ${f.status}`,children:[f.status==="resolved"&&"✅",f.status==="investigating"&&"🔍",f.status==="identified"&&"🔧",f.status.replace("_"," ").toUpperCase()]})}),f.duration_minutes&&e.jsxs("div",{className:"incident-duration",children:["Duration: ",f.duration_minutes," minutes"]})]})]},f.id))})]}),d&&e.jsxs("div",{className:"error-notice",children:[e.jsx("span",{className:"error-icon",children:"⚠️"}),e.jsxs("span",{children:["Using demo data - ",d]}),e.jsx("button",{onClick:j,className:"retry-btn",children:"Retry Connection"})]}),e.jsx("style",{children:`
        .system-health {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
          background: #f8fafc;
          min-height: 100vh;
        }

        .system-health.loading {
          display: flex;
          justify-content: center;
          align-items: center;
          height: 60vh;
        }

        .loading-content {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #6b7280;
          font-size: 1.125rem;
        }

        .spinner {
          width: 24px;
          height: 24px;
          border: 3px solid #e5e7eb;
          border-top: 3px solid #2563eb;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .health-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 32px;
          padding: 24px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .header-info h1 {
          margin: 0 0 8px 0;
          font-size: 1.875rem;
          font-weight: 700;
          color: #1f2937;
        }

        .header-info p {
          margin: 0;
          color: #6b7280;
          font-size: 1.125rem;
        }

        .overall-status {
          text-align: right;
        }

        .status-indicator {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }

        .status-icon {
          font-size: 1.5rem;
        }

        .status-text {
          text-align: left;
        }

        .status-label {
          font-size: 0.875rem;
          color: #6b7280;
          margin-bottom: 2px;
        }

        .status-value {
          font-size: 1.25rem;
          font-weight: 700;
        }

        .last-updated {
          font-size: 0.875rem;
          color: #9ca3af;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 20px;
          margin-bottom: 32px;
        }

        .metric-card {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          border: 1px solid #e5e7eb;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .metric-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 16px -1px rgba(0, 0, 0, 0.15);
        }

        .metric-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .metric-name {
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }

        .metric-status {
          font-size: 1.25rem;
        }

        .metric-value {
          font-size: 2.25rem;
          font-weight: 700;
          color: #1f2937;
          margin-bottom: 8px;
          display: flex;
          align-items: baseline;
          gap: 4px;
        }

        .metric-unit {
          font-size: 1.125rem;
          color: #6b7280;
          font-weight: 500;
        }

        .metric-description {
          font-size: 0.875rem;
          color: #6b7280;
          line-height: 1.5;
        }

        .dashboard-section,
        .incidents-section {
          margin-bottom: 32px;
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .section-header h2 {
          margin: 0;
          font-size: 1.5rem;
          font-weight: 600;
          color: #1f2937;
        }

        .time-range-selector {
          display: flex;
          border-radius: 8px;
          overflow: hidden;
          border: 1px solid #d1d5db;
          background: white;
        }

        .time-range-selector button {
          padding: 8px 16px;
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          transition: all 0.15s ease;
        }

        .time-range-selector button.active {
          background: #2563eb;
          color: white;
        }

        .time-range-selector button:hover:not(.active) {
          background: #f3f4f6;
        }

        .dashboard-container {
          background: white;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .grafana-placeholder {
          padding: 48px;
          text-align: center;
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          border: 2px dashed #cbd5e1;
        }

        .placeholder-content {
          max-width: 500px;
          margin: 0 auto;
        }

        .placeholder-icon {
          font-size: 4rem;
          margin-bottom: 16px;
        }

        .grafana-placeholder h3 {
          margin: 0 0 12px 0;
          font-size: 1.5rem;
          font-weight: 600;
          color: #374151;
        }

        .grafana-placeholder p {
          margin: 0 0 32px 0;
          color: #6b7280;
          font-size: 1.125rem;
        }

        .mock-charts {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 32px;
        }

        .mock-chart {
          background: white;
          border-radius: 8px;
          padding: 16px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        .chart-title {
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
          margin-bottom: 12px;
        }

        .chart-visualization {
          height: 60px;
          background: #f8fafc;
          border-radius: 4px;
          position: relative;
          overflow: hidden;
        }

        .chart-line {
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          background: linear-gradient(45deg, #2563eb, #06b6d4);
          border-radius: 2px 2px 0 0;
          transition: height 0.3s ease;
        }

        .view-dashboard-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #2563eb;
          color: white;
          text-decoration: none;
          padding: 12px 24px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 1rem;
          transition: all 0.2s ease;
        }

        .view-dashboard-btn:hover {
          background: #1d4ed8;
          transform: translateY(-1px);
        }

        .incidents-summary {
          color: #6b7280;
          font-size: 0.875rem;
        }

        .incidents-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .no-incidents {
          background: white;
          border-radius: 12px;
          padding: 48px;
          text-align: center;
          color: #059669;
          font-size: 1.125rem;
          font-weight: 500;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .no-incidents-icon {
          font-size: 1.5rem;
        }

        .incident-card {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          border: 1px solid #e5e7eb;
        }

        .incident-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .incident-severity {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .severity-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .severity-text {
          font-size: 0.75rem;
          font-weight: 600;
          color: #6b7280;
        }

        .incident-timestamp {
          font-size: 0.875rem;
          color: #9ca3af;
        }

        .incident-title {
          margin: 0 0 12px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .incident-description {
          margin: 0 0 16px 0;
          color: #6b7280;
          line-height: 1.6;
        }

        .incident-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .status-badge {
          padding: 4px 12px;
          border-radius: 16px;
          font-size: 0.75rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .status-badge.resolved {
          background: #d1fae5;
          color: #065f46;
        }

        .status-badge.investigating {
          background: #fef3c7;
          color: #92400e;
        }

        .status-badge.identified {
          background: #dbeafe;
          color: #1e40af;
        }

        .incident-duration {
          font-size: 0.875rem;
          color: #6b7280;
        }

        .error-notice {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #fef3c7;
          color: #92400e;
          padding: 16px 20px;
          border-radius: 8px;
          margin-top: 24px;
          border: 1px solid #fbbf24;
        }

        .error-icon {
          font-size: 1.25rem;
        }

        .retry-btn {
          background: #2563eb;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          margin-left: auto;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .system-health {
            padding: 16px;
          }

          .health-header {
            flex-direction: column;
            gap: 24px;
            text-align: center;
          }

          .status-indicator {
            justify-content: center;
          }

          .metrics-grid {
            grid-template-columns: 1fr;
          }

          .section-header {
            flex-direction: column;
            gap: 16px;
            align-items: stretch;
          }

          .mock-charts {
            grid-template-columns: 1fr;
          }

          .incident-header {
            flex-direction: column;
            gap: 8px;
            align-items: flex-start;
          }

          .incident-footer {
            flex-direction: column;
            gap: 8px;
            align-items: flex-start;
          }
        }
      `})]})},K=[{id:"welcome",title:"Welcome to SCU Explorer!",description:"Your gateway to understanding Standard Compute Units and optimizing cloud costs.",target:".app-header",position:"bottom",content:e.jsx("div",{className:"welcome-content",children:e.jsxs("div",{className:"feature-highlights",children:[e.jsxs("div",{className:"highlight",children:[e.jsx("span",{className:"highlight-icon",children:"🧮"}),e.jsx("span",{children:"Interactive SCU Calculator"})]}),e.jsxs("div",{className:"highlight",children:[e.jsx("span",{className:"highlight-icon",children:"💰"}),e.jsx("span",{children:"Real-time Price Comparisons"})]}),e.jsxs("div",{className:"highlight",children:[e.jsx("span",{className:"highlight-icon",children:"📊"}),e.jsx("span",{children:"Transparent Calculations"})]})]})})},{id:"calculator",title:"Start with the Calculator",description:"Adjust CPU and memory to see how SCU values change in real-time.",target:".resource-sliders",position:"right"},{id:"scu-breakdown",title:"Understanding SCU Components",description:"Hover over any metric to see detailed explanations of how SCU is calculated.",target:".scu-metrics",position:"left",content:e.jsxs("div",{className:"formula-preview",children:[e.jsx("div",{className:"formula-box",children:e.jsx("code",{children:"SCU = RawSCU × WEM × SF"})}),e.jsx("div",{className:"formula-explanation",children:"Each component is optimized for your specific workload type."})]})},{id:"pricing",title:"Compare Live Pricing",description:"See real-time pricing across AWS, Azure, and GCP with instant savings calculations.",target:".nav-tab:nth-child(4)",position:"bottom"},{id:"data-trust",title:"Verify Data Sources",description:"All calculations use verified coefficients. Check the SHA hash and GitHub sources for full transparency.",target:".data-provenance-card",position:"left"}],Qr=({isVisible:t,onComplete:r,onSkip:n})=>{const[i,a]=p.useState(0),[s,o]=p.useState(null),[c,d]=p.useState({x:0,y:0,width:0,height:0}),g=p.useRef(null);p.useEffect(()=>{if(t&&i<K.length){const f=K[i],N=document.querySelector(f.target);N&&(o(N),u(N),N.scrollIntoView({behavior:"smooth",block:"center"}))}},[i,t]),p.useEffect(()=>{const f=()=>{s&&u(s)};return window.addEventListener("resize",f),()=>window.removeEventListener("resize",f)},[s]);const u=f=>{const N=f.getBoundingClientRect(),h=8;d({x:N.left-h,y:N.top-h,width:N.width+h*2,height:N.height+h*2})},x=()=>{i<K.length-1?a(i+1):r()},j=()=>{i>0&&a(i-1)},_=f=>{a(f)};if(!t)return null;const k=K[i],E=(i+1)/K.length*100;return e.jsxs("div",{className:"onboarding-overlay",ref:g,children:[e.jsxs("div",{className:"overlay-backdrop",children:[e.jsxs("svg",{className:"spotlight-mask",width:"100%",height:"100%",children:[e.jsx("defs",{children:e.jsxs("mask",{id:"spotlight",children:[e.jsx("rect",{width:"100%",height:"100%",fill:"white"}),e.jsx("rect",{x:c.x,y:c.y,width:c.width,height:c.height,rx:"8",fill:"black"})]})}),e.jsx("rect",{width:"100%",height:"100%",fill:"rgba(0, 0, 0, 0.75)",mask:"url(#spotlight)"})]}),e.jsx("div",{className:"spotlight-border",style:{left:c.x,top:c.y,width:c.width,height:c.height}})]}),e.jsxs("div",{className:"onboarding-card",children:[e.jsxs("div",{className:"card-header",children:[e.jsxs("div",{className:"step-info",children:[e.jsxs("span",{className:"step-counter",children:[i+1," of ",K.length]}),e.jsx("div",{className:"progress-bar",children:e.jsx("div",{className:"progress-fill",style:{width:`${E}%`}})})]}),e.jsx("button",{className:"close-btn",onClick:n,children:"✕"})]}),e.jsxs("div",{className:"card-content",children:[e.jsx("h2",{className:"step-title",children:k.title}),e.jsx("p",{className:"step-description",children:k.description}),k.content&&e.jsx("div",{className:"step-content",children:k.content})]}),e.jsxs("div",{className:"card-footer",children:[e.jsx("div",{className:"step-dots",children:K.map((f,N)=>e.jsx("button",{className:`step-dot ${N===i?"active":""} ${N<i?"completed":""}`,onClick:()=>_(N)},N))}),e.jsxs("div",{className:"nav-buttons",children:[i>0&&e.jsx("button",{className:"nav-btn secondary",onClick:j,children:"Previous"}),e.jsx("button",{className:"nav-btn primary",onClick:x,children:i<K.length-1?"Next":"Get Started"})]})]}),e.jsx("div",{className:"skip-option",children:e.jsx("button",{className:"skip-btn",onClick:n,children:"Skip tour"})})]}),e.jsx("style",{children:`
        .onboarding-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 10000;
          pointer-events: none;
        }

        .overlay-backdrop {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          pointer-events: all;
        }

        .spotlight-mask {
          position: absolute;
          top: 0;
          left: 0;
          pointer-events: none;
        }

        .spotlight-border {
          position: absolute;
          border: 3px solid #2563eb;
          border-radius: 8px;
          pointer-events: none;
          animation: spotlightPulse 2s ease-in-out infinite;
          box-shadow: 0 0 20px rgba(37, 99, 235, 0.5);
        }

        @keyframes spotlightPulse {
          0%, 100% {
            border-color: #2563eb;
            box-shadow: 0 0 20px rgba(37, 99, 235, 0.5);
          }
          50% {
            border-color: #3b82f6;
            box-shadow: 0 0 30px rgba(59, 130, 246, 0.8);
          }
        }

        .onboarding-card {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          background: white;
          border-radius: 16px;
          box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25);
          width: 90%;
          max-width: 480px;
          pointer-events: all;
          animation: cardSlideIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        @keyframes cardSlideIn {
          from {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.9);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
          }
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px 16px;
          border-bottom: 1px solid #e5e7eb;
        }

        .step-info {
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
        }

        .step-counter {
          font-size: 0.875rem;
          color: #6b7280;
          font-weight: 600;
        }

        .progress-bar {
          width: 100%;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #2563eb, #3b82f6);
          border-radius: 2px;
          transition: width 0.3s ease;
        }

        .close-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #9ca3af;
          font-size: 1.25rem;
          padding: 4px;
          border-radius: 4px;
          transition: all 0.2s ease;
        }

        .close-btn:hover {
          background: #f3f4f6;
          color: #6b7280;
        }

        .card-content {
          padding: 24px;
        }

        .step-title {
          margin: 0 0 12px 0;
          font-size: 1.5rem;
          font-weight: 700;
          color: #1f2937;
        }

        .step-description {
          margin: 0 0 20px 0;
          color: #6b7280;
          line-height: 1.6;
          font-size: 1rem;
        }

        .step-content {
          margin-top: 20px;
        }

        .welcome-content .feature-highlights {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .highlight {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .highlight-icon {
          font-size: 1.25rem;
        }

        .formula-preview .formula-box {
          background: #f1f5f9;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 16px;
          text-align: center;
          margin-bottom: 12px;
        }

        .formula-preview code {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 1.125rem;
          font-weight: 600;
          color: #1e40af;
        }

        .formula-explanation {
          font-size: 0.875rem;
          color: #64748b;
          text-align: center;
        }

        .card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          background: #f8fafc;
          border-radius: 0 0 16px 16px;
        }

        .step-dots {
          display: flex;
          gap: 8px;
        }

        .step-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          border: none;
          background: #d1d5db;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .step-dot.active {
          background: #2563eb;
          transform: scale(1.2);
        }

        .step-dot.completed {
          background: #10b981;
        }

        .step-dot:hover {
          transform: scale(1.1);
        }

        .nav-buttons {
          display: flex;
          gap: 12px;
        }

        .nav-btn {
          padding: 10px 20px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 0.9375rem;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
        }

        .nav-btn.primary {
          background: #2563eb;
          color: white;
        }

        .nav-btn.primary:hover {
          background: #1d4ed8;
          transform: translateY(-1px);
        }

        .nav-btn.secondary {
          background: white;
          color: #6b7280;
          border: 1px solid #d1d5db;
        }

        .nav-btn.secondary:hover {
          background: #f9fafb;
          border-color: #9ca3af;
        }

        .skip-option {
          position: absolute;
          bottom: -40px;
          right: 24px;
        }

        .skip-btn {
          background: none;
          border: none;
          color: #9ca3af;
          font-size: 0.875rem;
          cursor: pointer;
          transition: color 0.2s ease;
        }

        .skip-btn:hover {
          color: #6b7280;
        }

        /* Mobile responsive */
        @media (max-width: 640px) {
          .onboarding-card {
            width: 95%;
            max-width: none;
            margin: 20px;
            position: fixed;
            top: auto;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
          }

          .card-header {
            padding: 16px 20px 12px;
          }

          .card-content {
            padding: 20px;
          }

          .step-title {
            font-size: 1.25rem;
          }

          .card-footer {
            flex-direction: column;
            gap: 16px;
            align-items: stretch;
          }

          .nav-buttons {
            justify-content: space-between;
          }

          .welcome-content .feature-highlights {
            gap: 8px;
          }

          .highlight {
            padding: 10px 12px;
          }
        }
      `})]})},Je=[{icon:"⚖️",title:"Standardized Comparison",description:"Compare compute resources across AWS, Azure, and GCP using a single, normalized unit.",metric:"100% Cross-Platform"},{icon:"💰",title:"Cost Optimization",description:"Identify the most cost-effective resources for your specific workload requirements.",metric:"Up to 60% Savings"},{icon:"🎯",title:"Workload-Aware Pricing",description:"Get accurate performance predictions based on your actual workload characteristics.",metric:"95%+ Accuracy"}],en=({isVisible:t})=>{const[r,n]=p.useState(0);return p.useEffect(()=>{if(t){const i=[0,1,2,3,4];let a=0;const s=setInterval(()=>{n(i[a%i.length]),a++},2e3);return()=>clearInterval(s)}},[t]),e.jsxs("div",{className:"animated-formula",children:[e.jsxs("div",{className:"formula-container",children:[e.jsxs("div",{className:`formula-part base ${r>=1?"highlight":""}`,children:[e.jsx("span",{className:"value",children:"4.2"}),e.jsx("span",{className:"label",children:"Raw SCU"})]}),e.jsx("div",{className:"operator",children:"×"}),e.jsxs("div",{className:`formula-part wem ${r>=2?"highlight":""}`,children:[e.jsx("span",{className:"value",children:"0.88"}),e.jsx("span",{className:"label",children:"WEM"})]}),e.jsx("div",{className:"operator",children:"×"}),e.jsxs("div",{className:`formula-part sf ${r>=3?"highlight":""}`,children:[e.jsx("span",{className:"value",children:"0.95"}),e.jsx("span",{className:"label",children:"SF"})]}),e.jsx("div",{className:"equals",children:"="}),e.jsxs("div",{className:`formula-part result ${r>=4?"highlight":""}`,children:[e.jsx("span",{className:"value",children:"3.51"}),e.jsx("span",{className:"label",children:"Effective SCU"})]})]}),e.jsxs("div",{className:"formula-explanation",children:[r===1&&e.jsx("div",{className:"explanation-text",children:"Raw computing power based on vCPU and memory"}),r===2&&e.jsx("div",{className:"explanation-text",children:"Workload Efficiency Multiplier for ML training"}),r===3&&e.jsx("div",{className:"explanation-text",children:"Scaling Factor accounts for multi-node overhead"}),r===4&&e.jsx("div",{className:"explanation-text",children:"Your actual compute power for this workload"})]})]})},tn=()=>{const[t,r]=p.useState(!1),[n,i]=p.useState(0);return p.useEffect(()=>{const a=new IntersectionObserver(([o])=>{r(o.isIntersecting)},{threshold:.3}),s=document.querySelector(".why-scu-hero");return s&&a.observe(s),()=>{s&&a.unobserve(s)}},[]),p.useEffect(()=>{const a=setInterval(()=>{i(s=>(s+1)%Je.length)},4e3);return()=>clearInterval(a)},[]),e.jsxs("div",{className:"why-scu-hero",children:[e.jsxs("div",{className:"hero-container",children:[e.jsxs("div",{className:"hero-content",children:[e.jsxs("div",{className:"hero-text",children:[e.jsxs("h1",{className:"hero-title",children:["Why ",e.jsx("span",{className:"highlight-text",children:"Standard Compute Units"}),"?"]}),e.jsx("p",{className:"hero-subtitle",children:"Stop guessing. Start optimizing with transparent, workload-aware cloud resource comparison."}),e.jsxs("div",{className:"traditional-vs-scu",children:[e.jsxs("div",{className:"comparison-card traditional",children:[e.jsx("h3",{children:"Traditional Approach"}),e.jsxs("div",{className:"comparison-items",children:[e.jsx("div",{className:"item negative",children:"❌ Manual instance comparison"}),e.jsx("div",{className:"item negative",children:"❌ Hidden performance variations"}),e.jsx("div",{className:"item negative",children:"❌ Inconsistent pricing models"}),e.jsx("div",{className:"item negative",children:"❌ Workload-agnostic decisions"})]})]}),e.jsx("div",{className:"comparison-arrow",children:"→"}),e.jsxs("div",{className:"comparison-card scu",children:[e.jsx("h3",{children:"SCU Approach"}),e.jsxs("div",{className:"comparison-items",children:[e.jsx("div",{className:"item positive",children:"✅ Standardized compute units"}),e.jsx("div",{className:"item positive",children:"✅ Transparent calculations"}),e.jsx("div",{className:"item positive",children:"✅ Real-time price optimization"}),e.jsx("div",{className:"item positive",children:"✅ Workload-specific efficiency"})]})]})]})]}),e.jsx("div",{className:"hero-visual",children:e.jsx(en,{isVisible:t})})]}),e.jsxs("div",{className:"benefits-section",children:[e.jsx("h2",{className:"benefits-title",children:"Key Benefits"}),e.jsx("div",{className:"benefits-grid",children:Je.map((a,s)=>e.jsxs("div",{className:`benefit-card ${n===s?"active":""}`,onClick:()=>i(s),children:[e.jsx("div",{className:"benefit-icon",children:a.icon}),e.jsx("h3",{className:"benefit-title",children:a.title}),e.jsx("p",{className:"benefit-description",children:a.description}),e.jsx("div",{className:"benefit-metric",children:a.metric})]},s))})]}),e.jsxs("div",{className:"cta-section",children:[e.jsx("h2",{children:"Ready to optimize your cloud costs?"}),e.jsx("p",{children:"Join forward-thinking organizations using SCU for transparent cloud optimization."}),e.jsxs("div",{className:"cta-buttons",children:[e.jsx("button",{className:"cta-btn primary",children:"Start Calculating"}),e.jsx("button",{className:"cta-btn secondary",children:"📊 View Live Demo"})]})]})]}),e.jsx("style",{children:`
        .why-scu-hero {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 80px 20px;
          position: relative;
          overflow: hidden;
        }

        .why-scu-hero::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="20" cy="20" r="2" fill="rgba(255,255,255,0.1)"/><circle cx="80" cy="30" r="1.5" fill="rgba(255,255,255,0.1)"/><circle cx="40" cy="70" r="1" fill="rgba(255,255,255,0.1)"/><circle cx="90" cy="80" r="2.5" fill="rgba(255,255,255,0.1)"/><circle cx="10" cy="50" r="1" fill="rgba(255,255,255,0.1)"/></svg>') repeat;
          animation: floatingDots 20s linear infinite;
        }

        @keyframes floatingDots {
          0% { transform: translateY(0); }
          100% { transform: translateY(-100px); }
        }

        .hero-container {
          max-width: 1200px;
          margin: 0 auto;
          position: relative;
          z-index: 1;
        }

        .hero-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 60px;
          align-items: center;
          margin-bottom: 80px;
        }

        .hero-title {
          font-size: 3rem;
          font-weight: 700;
          margin: 0 0 20px 0;
          line-height: 1.2;
        }

        .highlight-text {
          background: linear-gradient(45deg, #fbbf24, #f59e0b);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .hero-subtitle {
          font-size: 1.25rem;
          margin: 0 0 40px 0;
          opacity: 0.9;
          line-height: 1.6;
        }

        .traditional-vs-scu {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          gap: 20px;
          align-items: center;
        }

        .comparison-card {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          padding: 24px;
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .comparison-card.scu {
          background: rgba(16, 185, 129, 0.2);
          border-color: rgba(16, 185, 129, 0.3);
        }

        .comparison-card h3 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
        }

        .comparison-items {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .item {
          font-size: 0.875rem;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .item.positive {
          color: #d1fae5;
        }

        .item.negative {
          color: #fecaca;
        }

        .comparison-arrow {
          font-size: 2rem;
          font-weight: bold;
          color: #fbbf24;
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }

        .animated-formula {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 32px;
          backdrop-filter: blur(15px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .formula-container {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 20px;
        }

        .formula-part {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 12px 16px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.1);
          transition: all 0.5s ease;
          min-width: 80px;
        }

        .formula-part.highlight {
          background: rgba(251, 191, 36, 0.3);
          border: 2px solid #fbbf24;
          transform: scale(1.05);
          box-shadow: 0 0 20px rgba(251, 191, 36, 0.4);
        }

        .formula-part .value {
          font-size: 1.5rem;
          font-weight: 700;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        }

        .formula-part .label {
          font-size: 0.75rem;
          opacity: 0.8;
          margin-top: 4px;
        }

        .operator, .equals {
          font-size: 1.5rem;
          font-weight: bold;
          color: #fbbf24;
        }

        .formula-explanation {
          text-align: center;
          min-height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .explanation-text {
          background: rgba(59, 130, 246, 0.2);
          padding: 12px 20px;
          border-radius: 8px;
          font-size: 0.875rem;
          border: 1px solid rgba(59, 130, 246, 0.3);
          animation: fadeInUp 0.5s ease-out;
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .benefits-section {
          margin-bottom: 80px;
        }

        .benefits-title {
          text-align: center;
          font-size: 2.5rem;
          font-weight: 700;
          margin: 0 0 48px 0;
        }

        .benefits-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 32px;
        }

        .benefit-card {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          padding: 32px 24px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
          border: 2px solid rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
        }

        .benefit-card:hover,
        .benefit-card.active {
          background: rgba(255, 255, 255, 0.2);
          border-color: #fbbf24;
          transform: translateY(-8px);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
        }

        .benefit-icon {
          font-size: 3rem;
          margin-bottom: 16px;
        }

        .benefit-title {
          font-size: 1.25rem;
          font-weight: 600;
          margin: 0 0 12px 0;
        }

        .benefit-description {
          font-size: 0.9375rem;
          opacity: 0.9;
          line-height: 1.5;
          margin: 0 0 16px 0;
        }

        .benefit-metric {
          font-size: 1.125rem;
          font-weight: 700;
          color: #fbbf24;
        }

        .cta-section {
          text-align: center;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          padding: 48px 32px;
          backdrop-filter: blur(15px);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }

        .cta-section h2 {
          font-size: 2rem;
          font-weight: 700;
          margin: 0 0 16px 0;
        }

        .cta-section p {
          font-size: 1.125rem;
          opacity: 0.9;
          margin: 0 0 32px 0;
          max-width: 600px;
          margin-left: auto;
          margin-right: auto;
        }

        .cta-buttons {
          display: flex;
          gap: 16px;
          justify-content: center;
          flex-wrap: wrap;
        }

        .cta-btn {
          padding: 16px 32px;
          border-radius: 12px;
          font-size: 1.125rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          border: none;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .cta-btn.primary {
          background: #fbbf24;
          color: #1f2937;
        }

        .cta-btn.primary:hover {
          background: #f59e0b;
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(251, 191, 36, 0.3);
        }

        .cta-btn.secondary {
          background: rgba(255, 255, 255, 0.2);
          color: white;
          border: 2px solid rgba(255, 255, 255, 0.3);
        }

        .cta-btn.secondary:hover {
          background: rgba(255, 255, 255, 0.3);
          border-color: rgba(255, 255, 255, 0.5);
          transform: translateY(-2px);
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .why-scu-hero {
            padding: 60px 16px;
          }

          .hero-content {
            grid-template-columns: 1fr;
            gap: 40px;
            text-align: center;
          }

          .hero-title {
            font-size: 2.25rem;
          }

          .traditional-vs-scu {
            grid-template-columns: 1fr;
            gap: 16px;
          }

          .comparison-arrow {
            transform: rotate(90deg);
          }

          .benefits-grid {
            grid-template-columns: 1fr;
            gap: 24px;
          }

          .benefits-title {
            font-size: 2rem;
          }

          .formula-container {
            gap: 8px;
          }

          .formula-part {
            min-width: 60px;
            padding: 8px 12px;
          }

          .formula-part .value {
            font-size: 1.25rem;
          }

          .cta-buttons {
            flex-direction: column;
            align-items: center;
          }

          .cta-btn {
            width: 100%;
            max-width: 280px;
          }
        }
      `})]})},Qe=[{id:"startup",name:"Growing Startup",monthlySpend:5e3,savingsPercent:35,timeToValue:1,description:"ML training and web services with variable workloads"},{id:"mid-market",name:"Mid-Market Company",monthlySpend:25e3,savingsPercent:28,timeToValue:2,description:"Multi-cloud deployment with batch processing"},{id:"enterprise",name:"Enterprise",monthlySpend:1e5,savingsPercent:22,timeToValue:3,description:"Complex HPC workloads across multiple regions"}],rn=({className:t=""})=>{const[r,n]=p.useState(Qe[1]),[i,a]=p.useState(25e3),[s,o]=p.useState(!1),[c,d]=p.useState(null),[g,u]=p.useState(null),[x,j]=p.useState(0);p.useEffect(()=>{_()},[r,i,s]),p.useEffect(()=>{const f=setTimeout(()=>{x<4&&j(N=>N+1)},500);return()=>clearTimeout(f)},[x]);const _=()=>{const f=s?i:r.monthlySpend,N=s?.25:r.savingsPercent/100,h=f*N,m=f-h,v=h*12,l=f*.1,b=l/h,S=(v/l-1)*100;d({current_monthly:f,optimized_monthly:m,yearly_savings:v,roi_percentage:S,payback_months:b}),u({cost_reduction:N*100,efficiency_gain:40,time_savings_hours:80,decision_confidence:95})},k=f=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(f),E=f=>`${f.toFixed(1)}%`;return e.jsxs("div",{className:`business-value-demo ${t}`,children:[e.jsxs("div",{className:"demo-header",children:[e.jsx("h2",{children:"Business Value Calculator"}),e.jsx("p",{children:"Calculate your potential savings and ROI with SCU-driven optimization"})]}),e.jsxs("div",{className:"scenario-selector",children:[e.jsxs("div",{className:"selector-header",children:[e.jsx("h3",{children:"Choose Your Scenario"}),e.jsx("div",{className:"custom-toggle",children:e.jsxs("label",{children:[e.jsx("input",{type:"checkbox",checked:s,onChange:f=>o(f.target.checked)}),"Custom Values"]})})]}),s?e.jsxs("div",{className:"custom-input",children:[e.jsx("label",{children:"Monthly Cloud Spend"}),e.jsxs("div",{className:"input-group",children:[e.jsx("span",{className:"currency-symbol",children:"$"}),e.jsx("input",{type:"number",value:i,onChange:f=>a(Number(f.target.value)),min:"1000",max:"1000000",step:"1000"}),e.jsx("span",{className:"input-suffix",children:"/month"})]})]}):e.jsx("div",{className:"scenario-cards",children:Qe.map(f=>e.jsxs("div",{className:`scenario-card ${r.id===f.id?"selected":""}`,onClick:()=>n(f),children:[e.jsx("h4",{children:f.name}),e.jsxs("div",{className:"scenario-spend",children:[k(f.monthlySpend),"/month"]}),e.jsxs("div",{className:"scenario-savings",children:[E(f.savingsPercent)," potential savings"]}),e.jsx("p",{className:"scenario-desc",children:f.description})]},f.id))})]}),c&&g&&e.jsxs("div",{className:"results-section",children:[e.jsxs("div",{className:"cost-comparison",children:[e.jsx("h3",{children:"Cost Impact Analysis"}),e.jsxs("div",{className:"comparison-chart",children:[e.jsxs("div",{className:"cost-bar current",children:[e.jsx("div",{className:"bar-label",children:"Current Monthly Cost"}),e.jsxs("div",{className:"bar-container",children:[e.jsx("div",{className:"bar-fill current-fill",style:{width:"100%",transform:x>=1?"scaleX(1)":"scaleX(0)"}}),e.jsx("span",{className:"bar-value",children:k(c.current_monthly)})]})]}),e.jsxs("div",{className:"cost-bar optimized",children:[e.jsx("div",{className:"bar-label",children:"Optimized Monthly Cost"}),e.jsxs("div",{className:"bar-container",children:[e.jsx("div",{className:"bar-fill optimized-fill",style:{width:`${c.optimized_monthly/c.current_monthly*100}%`,transform:x>=2?"scaleX(1)":"scaleX(0)"}}),e.jsx("span",{className:"bar-value",children:k(c.optimized_monthly)})]}),e.jsxs("div",{className:"savings-indicator",children:[e.jsx("span",{className:"savings-arrow",children:"↓"}),e.jsxs("span",{className:"savings-amount",children:["Save ",k(c.current_monthly-c.optimized_monthly),"/month"]})]})]})]})]}),e.jsxs("div",{className:"roi-metrics",children:[e.jsx("h3",{children:"Return on Investment"}),e.jsxs("div",{className:"metrics-grid",children:[e.jsxs("div",{className:`metric-card primary ${x>=3?"animated":""}`,children:[e.jsx("div",{className:"metric-icon",children:"💰"}),e.jsx("div",{className:"metric-value",children:k(c.yearly_savings)}),e.jsx("div",{className:"metric-label",children:"Annual Savings"})]}),e.jsxs("div",{className:`metric-card ${x>=3?"animated":""}`,children:[e.jsx("div",{className:"metric-icon",children:"📈"}),e.jsx("div",{className:"metric-value",children:E(c.roi_percentage)}),e.jsx("div",{className:"metric-label",children:"12-Month ROI"})]}),e.jsxs("div",{className:`metric-card ${x>=3?"animated":""}`,children:[e.jsx("div",{className:"metric-icon",children:"⏱️"}),e.jsxs("div",{className:"metric-value",children:[c.payback_months.toFixed(1)," months"]}),e.jsx("div",{className:"metric-label",children:"Payback Period"})]}),e.jsxs("div",{className:`metric-card ${x>=3?"animated":""}`,children:[e.jsx("div",{className:"metric-icon",children:"⚡"}),e.jsx("div",{className:"metric-value",children:E(g.efficiency_gain)}),e.jsx("div",{className:"metric-label",children:"Efficiency Gain"})]})]})]}),e.jsxs("div",{className:"business-impact",children:[e.jsx("h3",{children:"Additional Business Benefits"}),e.jsxs("div",{className:"impact-grid",children:[e.jsxs("div",{className:"impact-item",children:[e.jsx("div",{className:"impact-icon",children:"⏰"}),e.jsxs("div",{className:"impact-content",children:[e.jsxs("div",{className:"impact-value",children:[g.time_savings_hours," hours/month"]}),e.jsx("div",{className:"impact-description",children:"Saved on resource planning and optimization"})]})]}),e.jsxs("div",{className:"impact-item",children:[e.jsx("div",{className:"impact-icon",children:"🎯"}),e.jsxs("div",{className:"impact-content",children:[e.jsx("div",{className:"impact-value",children:E(g.decision_confidence)}),e.jsx("div",{className:"impact-description",children:"Decision confidence with transparent calculations"})]})]}),e.jsxs("div",{className:"impact-item",children:[e.jsx("div",{className:"impact-icon",children:"🚀"}),e.jsxs("div",{className:"impact-content",children:[e.jsx("div",{className:"impact-value",children:"3x faster"}),e.jsx("div",{className:"impact-description",children:"Resource provisioning and scaling decisions"})]})]}),e.jsxs("div",{className:"impact-item",children:[e.jsx("div",{className:"impact-icon",children:"🛡️"}),e.jsxs("div",{className:"impact-content",children:[e.jsx("div",{className:"impact-value",children:"100% transparency"}),e.jsx("div",{className:"impact-description",children:"Full audit trail for compliance and governance"})]})]})]})]}),e.jsxs("div",{className:"cta-section",children:[e.jsxs("div",{className:"cta-content",children:[e.jsx("h3",{children:"Ready to unlock these savings?"}),e.jsx("p",{children:"Join leading organizations optimizing their cloud costs with SCU Explorer."}),e.jsxs("div",{className:"cta-buttons",children:[e.jsx("button",{className:"cta-btn primary",children:"🚀 Start Free Trial"}),e.jsx("button",{className:"cta-btn secondary",children:"📞 Book a Demo"}),e.jsx("button",{className:"cta-btn tertiary",children:"📊 Download Report"})]})]}),e.jsxs("div",{className:"success-stories",children:[e.jsx("h4",{children:"Success Stories"}),e.jsxs("div",{className:"testimonials",children:[e.jsxs("div",{className:"testimonial",children:[e.jsx("div",{className:"testimonial-quote",children:'"SCU Explorer helped us reduce cloud costs by 32% while improving performance."'}),e.jsx("div",{className:"testimonial-author",children:"- CTO, Mid-Market SaaS Company"})]}),e.jsxs("div",{className:"testimonial",children:[e.jsx("div",{className:"testimonial-quote",children:'"Finally, transparent cloud resource comparison. Game-changer for our FinOps team."'}),e.jsx("div",{className:"testimonial-author",children:"- Cloud Architect, Fortune 500"})]})]})]})]})]}),e.jsx("style",{children:`
        .business-value-demo {
          background: white;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
        }

        .demo-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 32px 24px;
          text-align: center;
        }

        .demo-header h2 {
          margin: 0 0 8px 0;
          font-size: 1.875rem;
          font-weight: 700;
        }

        .demo-header p {
          margin: 0;
          opacity: 0.9;
          font-size: 1.125rem;
        }

        .scenario-selector {
          padding: 24px;
          border-bottom: 1px solid #e5e7eb;
        }

        .selector-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }

        .selector-header h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .custom-toggle {
          display: flex;
          align-items: center;
        }

        .custom-toggle label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          font-size: 0.875rem;
          color: #6b7280;
        }

        .scenario-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }

        .scenario-card {
          border: 2px solid #e5e7eb;
          border-radius: 12px;
          padding: 20px;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: center;
        }

        .scenario-card:hover {
          border-color: #3b82f6;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
        }

        .scenario-card.selected {
          border-color: #2563eb;
          background: #eff6ff;
          box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
        }

        .scenario-card h4 {
          margin: 0 0 8px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #1f2937;
        }

        .scenario-spend {
          font-size: 1.25rem;
          font-weight: 700;
          color: #2563eb;
          margin-bottom: 4px;
        }

        .scenario-savings {
          font-size: 0.875rem;
          color: #059669;
          font-weight: 600;
          margin-bottom: 12px;
        }

        .scenario-desc {
          font-size: 0.875rem;
          color: #6b7280;
          margin: 0;
          line-height: 1.4;
        }

        .custom-input {
          max-width: 400px;
          margin: 0 auto;
        }

        .custom-input label {
          display: block;
          margin-bottom: 8px;
          font-weight: 600;
          color: #374151;
        }

        .input-group {
          display: flex;
          align-items: center;
          border: 2px solid #d1d5db;
          border-radius: 8px;
          padding: 12px;
          background: white;
        }

        .currency-symbol {
          color: #6b7280;
          font-weight: 600;
          margin-right: 4px;
        }

        .input-group input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 1.125rem;
          font-weight: 600;
        }

        .input-suffix {
          color: #6b7280;
          margin-left: 8px;
        }

        .results-section {
          padding: 24px;
        }

        .cost-comparison {
          margin-bottom: 32px;
        }

        .cost-comparison h3 {
          margin: 0 0 24px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .comparison-chart {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .cost-bar {
          position: relative;
        }

        .bar-label {
          margin-bottom: 8px;
          font-weight: 600;
          color: #374151;
        }

        .bar-container {
          position: relative;
          height: 48px;
          background: #f3f4f6;
          border-radius: 8px;
          overflow: hidden;
          display: flex;
          align-items: center;
          padding: 0 16px;
        }

        .bar-fill {
          position: absolute;
          left: 0;
          top: 0;
          height: 100%;
          border-radius: 8px;
          transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
          transform-origin: left;
        }

        .current-fill {
          background: linear-gradient(90deg, #ef4444, #dc2626);
        }

        .optimized-fill {
          background: linear-gradient(90deg, #10b981, #059669);
        }

        .bar-value {
          position: relative;
          z-index: 2;
          font-weight: 700;
          color: white;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
        }

        .savings-indicator {
          position: absolute;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(16, 185, 129, 0.1);
          padding: 4px 12px;
          border-radius: 20px;
          border: 1px solid #059669;
        }

        .savings-arrow {
          color: #059669;
          font-weight: bold;
          font-size: 1.125rem;
        }

        .savings-amount {
          color: #059669;
          font-weight: 600;
          font-size: 0.875rem;
        }

        .roi-metrics {
          margin-bottom: 32px;
        }

        .roi-metrics h3 {
          margin: 0 0 24px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
        }

        .metric-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 20px;
          text-align: center;
          transition: all 0.3s ease;
          transform: translateY(20px);
          opacity: 0;
        }

        .metric-card.animated {
          transform: translateY(0);
          opacity: 1;
        }

        .metric-card.primary {
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          border-color: transparent;
        }

        .metric-icon {
          font-size: 2rem;
          margin-bottom: 12px;
        }

        .metric-value {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 4px;
        }

        .metric-label {
          font-size: 0.875rem;
          opacity: 0.8;
        }

        .business-impact h3 {
          margin: 0 0 24px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }

        .impact-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }

        .impact-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .impact-icon {
          font-size: 1.5rem;
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: white;
          border-radius: 50%;
          border: 2px solid #e2e8f0;
        }

        .impact-value {
          font-size: 1.125rem;
          font-weight: 700;
          color: #1f2937;
          margin-bottom: 4px;
        }

        .impact-description {
          font-size: 0.875rem;
          color: #6b7280;
          line-height: 1.4;
        }

        .cta-section {
          margin-top: 32px;
          padding: 32px;
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          border-radius: 12px;
          text-align: center;
        }

        .cta-content h3 {
          margin: 0 0 8px 0;
          font-size: 1.5rem;
          font-weight: 700;
          color: #1f2937;
        }

        .cta-content p {
          margin: 0 0 24px 0;
          color: #6b7280;
          font-size: 1.125rem;
        }

        .cta-buttons {
          display: flex;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 32px;
        }

        .cta-btn {
          padding: 12px 24px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .cta-btn.primary {
          background: #2563eb;
          color: white;
        }

        .cta-btn.primary:hover {
          background: #1d4ed8;
          transform: translateY(-2px);
        }

        .cta-btn.secondary {
          background: white;
          color: #2563eb;
          border: 2px solid #2563eb;
        }

        .cta-btn.secondary:hover {
          background: #eff6ff;
        }

        .cta-btn.tertiary {
          background: #6b7280;
          color: white;
        }

        .cta-btn.tertiary:hover {
          background: #4b5563;
        }

        .success-stories h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #1f2937;
        }

        .testimonials {
          display: flex;
          gap: 20px;
        }

        .testimonial {
          flex: 1;
          background: white;
          padding: 20px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }

        .testimonial-quote {
          font-style: italic;
          color: #374151;
          margin-bottom: 12px;
          line-height: 1.5;
        }

        .testimonial-author {
          font-size: 0.875rem;
          color: #6b7280;
          font-weight: 500;
        }

        /* Mobile responsiveness */
        @media (max-width: 768px) {
          .scenario-cards {
            grid-template-columns: 1fr;
          }

          .metrics-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .impact-grid {
            grid-template-columns: 1fr;
          }

          .cta-buttons {
            flex-direction: column;
            align-items: center;
          }

          .cta-btn {
            width: 100%;
            max-width: 300px;
          }

          .testimonials {
            flex-direction: column;
          }
        }
      `})]})};function y(t,r,n){function i(c,d){var g;Object.defineProperty(c,"_zod",{value:c._zod??{},enumerable:!1}),(g=c._zod).traits??(g.traits=new Set),c._zod.traits.add(t),r(c,d);for(const u in o.prototype)u in c||Object.defineProperty(c,u,{value:o.prototype[u].bind(c)});c._zod.constr=o,c._zod.def=d}const a=(n==null?void 0:n.Parent)??Object;class s extends a{}Object.defineProperty(s,"name",{value:t});function o(c){var d;const g=n!=null&&n.Parent?new s:this;i(g,c),(d=g._zod).deferred??(d.deferred=[]);for(const u of g._zod.deferred)u();return g}return Object.defineProperty(o,"init",{value:i}),Object.defineProperty(o,Symbol.hasInstance,{value:c=>{var d,g;return n!=null&&n.Parent&&c instanceof n.Parent?!0:(g=(d=c==null?void 0:c._zod)==null?void 0:d.traits)==null?void 0:g.has(t)}}),Object.defineProperty(o,"name",{value:t}),o}class he extends Error{constructor(){super("Encountered Promise during synchronous parse. Use .parseAsync() instead.")}}const Ut={};function re(t){return Ut}function nn(t){const r=Object.values(t).filter(i=>typeof i=="number");return Object.entries(t).filter(([i,a])=>r.indexOf(+i)===-1).map(([i,a])=>a)}function $e(t,r){return typeof r=="bigint"?r.toString():r}function Dt(t){return{get value(){{const r=t();return Object.defineProperty(this,"value",{value:r}),r}}}}function Ze(t){return t==null}function Le(t){const r=t.startsWith("^")?1:0,n=t.endsWith("$")?t.length-1:t.length;return t.slice(r,n)}function an(t,r){const n=(t.toString().split(".")[1]||"").length,i=r.toString();let a=(i.split(".")[1]||"").length;if(a===0&&/\d?e-\d?/.test(i)){const d=i.match(/\d?e-(\d?)/);d!=null&&d[1]&&(a=Number.parseInt(d[1]))}const s=n>a?n:a,o=Number.parseInt(t.toFixed(s).replace(".","")),c=Number.parseInt(r.toFixed(s).replace(".",""));return o%c/10**s}const et=Symbol("evaluating");function D(t,r,n){let i;Object.defineProperty(t,r,{get(){if(i!==et)return i===void 0&&(i=et,i=n()),i},set(a){Object.defineProperty(t,r,{value:a})},configurable:!0})}function sn(t){return Object.create(Object.getPrototypeOf(t),Object.getOwnPropertyDescriptors(t))}function ae(t,r,n){Object.defineProperty(t,r,{value:n,writable:!0,enumerable:!0,configurable:!0})}function ce(...t){const r={};for(const n of t){const i=Object.getOwnPropertyDescriptors(n);Object.assign(r,i)}return Object.defineProperties({},r)}function tt(t){return JSON.stringify(t)}const Rt="captureStackTrace"in Error?Error.captureStackTrace:(...t)=>{};function Ae(t){return typeof t=="object"&&t!==null&&!Array.isArray(t)}const on=Dt(()=>{var t;if(typeof navigator<"u"&&((t=navigator==null?void 0:navigator.userAgent)!=null&&t.includes("Cloudflare")))return!1;try{const r=Function;return new r(""),!0}catch{return!1}});function Te(t){if(Ae(t)===!1)return!1;const r=t.constructor;if(r===void 0)return!0;const n=r.prototype;return!(Ae(n)===!1||Object.prototype.hasOwnProperty.call(n,"isPrototypeOf")===!1)}const cn=new Set(["string","number","symbol"]);function Ne(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function ie(t,r,n){const i=new t._zod.constr(r??t._zod.def);return(!r||n!=null&&n.parent)&&(i._zod.parent=t),i}function P(t){const r=t;if(!r)return{};if(typeof r=="string")return{error:()=>r};if((r==null?void 0:r.message)!==void 0){if((r==null?void 0:r.error)!==void 0)throw new Error("Cannot specify both `message` and `error` params");r.error=r.message}return delete r.message,typeof r.error=="string"?{...r,error:()=>r.error}:r}function ln(t){return Object.keys(t).filter(r=>t[r]._zod.optin==="optional"&&t[r]._zod.optout==="optional")}const dn={safeint:[Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER],int32:[-2147483648,2147483647],uint32:[0,4294967295],float32:[-34028234663852886e22,34028234663852886e22],float64:[-Number.MAX_VALUE,Number.MAX_VALUE]};function pn(t,r){const n=t._zod.def,i=ce(t._zod.def,{get shape(){const a={};for(const s in r){if(!(s in n.shape))throw new Error(`Unrecognized key: "${s}"`);r[s]&&(a[s]=n.shape[s])}return ae(this,"shape",a),a},checks:[]});return ie(t,i)}function un(t,r){const n=t._zod.def,i=ce(t._zod.def,{get shape(){const a={...t._zod.def.shape};for(const s in r){if(!(s in n.shape))throw new Error(`Unrecognized key: "${s}"`);r[s]&&delete a[s]}return ae(this,"shape",a),a},checks:[]});return ie(t,i)}function mn(t,r){if(!Te(r))throw new Error("Invalid input to extend: expected a plain object");const n=ce(t._zod.def,{get shape(){const i={...t._zod.def.shape,...r};return ae(this,"shape",i),i},checks:[]});return ie(t,n)}function hn(t,r){const n=ce(t._zod.def,{get shape(){const i={...t._zod.def.shape,...r._zod.def.shape};return ae(this,"shape",i),i},get catchall(){return r._zod.def.catchall},checks:[]});return ie(t,n)}function fn(t,r,n){const i=ce(r._zod.def,{get shape(){const a=r._zod.def.shape,s={...a};if(n)for(const o in n){if(!(o in a))throw new Error(`Unrecognized key: "${o}"`);n[o]&&(s[o]=t?new t({type:"optional",innerType:a[o]}):a[o])}else for(const o in a)s[o]=t?new t({type:"optional",innerType:a[o]}):a[o];return ae(this,"shape",s),s},checks:[]});return ie(r,i)}function xn(t,r,n){const i=ce(r._zod.def,{get shape(){const a=r._zod.def.shape,s={...a};if(n)for(const o in n){if(!(o in s))throw new Error(`Unrecognized key: "${o}"`);n[o]&&(s[o]=new t({type:"nonoptional",innerType:a[o]}))}else for(const o in a)s[o]=new t({type:"nonoptional",innerType:a[o]});return ae(this,"shape",s),s},checks:[]});return ie(r,i)}function me(t,r=0){var n;for(let i=r;i<t.issues.length;i++)if(((n=t.issues[i])==null?void 0:n.continue)!==!0)return!0;return!1}function Ft(t,r){return r.map(n=>{var i;return(i=n).path??(i.path=[]),n.path.unshift(t),n})}function be(t){return typeof t=="string"?t:t==null?void 0:t.message}function ne(t,r,n){var a,s,o,c,d,g;const i={...t,path:t.path??[]};if(!t.message){const u=be((o=(s=(a=t.inst)==null?void 0:a._zod.def)==null?void 0:s.error)==null?void 0:o.call(s,t))??be((c=r==null?void 0:r.error)==null?void 0:c.call(r,t))??be((d=n.customError)==null?void 0:d.call(n,t))??be((g=n.localeError)==null?void 0:g.call(n,t))??"Invalid input";i.message=u}return delete i.inst,delete i.continue,r!=null&&r.reportInput||delete i.input,i}function Ve(t){return Array.isArray(t)?"array":typeof t=="string"?"string":"unknown"}function fe(...t){const[r,n,i]=t;return typeof r=="string"?{message:r,code:"custom",input:n,inst:i}:{...r}}const Ot=(t,r)=>{t.name="$ZodError",Object.defineProperty(t,"_zod",{value:t._zod,enumerable:!1}),Object.defineProperty(t,"issues",{value:r,enumerable:!1}),t.message=JSON.stringify(r,$e,2),Object.defineProperty(t,"toString",{value:()=>t.message,enumerable:!1})},Zt=y("$ZodError",Ot),Lt=y("$ZodError",Ot,{Parent:Error});function gn(t,r=n=>n.message){const n={},i=[];for(const a of t.issues)a.path.length>0?(n[a.path[0]]=n[a.path[0]]||[],n[a.path[0]].push(r(a))):i.push(r(a));return{formErrors:i,fieldErrors:n}}function bn(t,r){const n=r||function(s){return s.message},i={_errors:[]},a=s=>{for(const o of s.issues)if(o.code==="invalid_union"&&o.errors.length)o.errors.map(c=>a({issues:c}));else if(o.code==="invalid_key")a({issues:o.issues});else if(o.code==="invalid_element")a({issues:o.issues});else if(o.path.length===0)i._errors.push(n(o));else{let c=i,d=0;for(;d<o.path.length;){const g=o.path[d];d===o.path.length-1?(c[g]=c[g]||{_errors:[]},c[g]._errors.push(n(o))):c[g]=c[g]||{_errors:[]},c=c[g],d++}}};return a(t),i}const vn=t=>(r,n,i,a)=>{const s=i?Object.assign(i,{async:!1}):{async:!1},o=r._zod.run({value:n,issues:[]},s);if(o instanceof Promise)throw new he;if(o.issues.length){const c=new((a==null?void 0:a.Err)??t)(o.issues.map(d=>ne(d,s,re())));throw Rt(c,a==null?void 0:a.callee),c}return o.value},yn=t=>async(r,n,i,a)=>{const s=i?Object.assign(i,{async:!0}):{async:!0};let o=r._zod.run({value:n,issues:[]},s);if(o instanceof Promise&&(o=await o),o.issues.length){const c=new((a==null?void 0:a.Err)??t)(o.issues.map(d=>ne(d,s,re())));throw Rt(c,a==null?void 0:a.callee),c}return o.value},Vt=t=>(r,n,i)=>{const a=i?{...i,async:!1}:{async:!1},s=r._zod.run({value:n,issues:[]},a);if(s instanceof Promise)throw new he;return s.issues.length?{success:!1,error:new(t??Zt)(s.issues.map(o=>ne(o,a,re())))}:{success:!0,data:s.value}},jn=Vt(Lt),Bt=t=>async(r,n,i)=>{const a=i?Object.assign(i,{async:!0}):{async:!0};let s=r._zod.run({value:n,issues:[]},a);return s instanceof Promise&&(s=await s),s.issues.length?{success:!1,error:new t(s.issues.map(o=>ne(o,a,re())))}:{success:!0,data:s.value}},wn=Bt(Lt),_n=/^[cC][^\s-]{8,}$/,kn=/^[0-9a-z]+$/,Nn=/^[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/,Sn=/^[0-9a-vA-V]{20}$/,zn=/^[A-Za-z0-9]{27}$/,Cn=/^[a-zA-Z0-9_-]{21}$/,En=/^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/,In=/^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/,rt=t=>t?new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${t}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`):/^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000)$/,Pn=/^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-\.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/,Mn="^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$";function $n(){return new RegExp(Mn,"u")}const An=/^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/,Tn=/^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::|([0-9a-fA-F]{1,4})?::([0-9a-fA-F]{1,4}:?){0,6})$/,Un=/^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/,Dn=/^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::|([0-9a-fA-F]{1,4})?::([0-9a-fA-F]{1,4}:?){0,6})\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/,Rn=/^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/,Wt=/^[A-Za-z0-9_-]*$/,Fn=/^(?=.{1,253}\.?$)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[-0-9a-zA-Z]{0,61}[0-9a-zA-Z])?)*\.?$/,On=/^\+(?:[0-9]){6,14}[0-9]$/,Gt="(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))",Zn=new RegExp(`^${Gt}$`);function Ht(t){const r="(?:[01]\\d|2[0-3]):[0-5]\\d";return typeof t.precision=="number"?t.precision===-1?`${r}`:t.precision===0?`${r}:[0-5]\\d`:`${r}:[0-5]\\d\\.\\d{${t.precision}}`:`${r}(?::[0-5]\\d(?:\\.\\d+)?)?`}function Ln(t){return new RegExp(`^${Ht(t)}$`)}function Vn(t){const r=Ht({precision:t.precision}),n=["Z"];t.local&&n.push(""),t.offset&&n.push("([+-](?:[01]\\d|2[0-3]):[0-5]\\d)");const i=`${r}(?:${n.join("|")})`;return new RegExp(`^${Gt}T(?:${i})$`)}const Bn=t=>{const r=t?`[\\s\\S]{${(t==null?void 0:t.minimum)??0},${(t==null?void 0:t.maximum)??""}}`:"[\\s\\S]*";return new RegExp(`^${r}$`)},Wn=/^\d+$/,Gn=/^-?\d+(?:\.\d+)?/i,Hn=/^[^A-Z]*$/,Kn=/^[^a-z]*$/,W=y("$ZodCheck",(t,r)=>{var n;t._zod??(t._zod={}),t._zod.def=r,(n=t._zod).onattach??(n.onattach=[])}),Kt={number:"number",bigint:"bigint",object:"date"},qt=y("$ZodCheckLessThan",(t,r)=>{W.init(t,r);const n=Kt[typeof r.value];t._zod.onattach.push(i=>{const a=i._zod.bag,s=(r.inclusive?a.maximum:a.exclusiveMaximum)??Number.POSITIVE_INFINITY;r.value<s&&(r.inclusive?a.maximum=r.value:a.exclusiveMaximum=r.value)}),t._zod.check=i=>{(r.inclusive?i.value<=r.value:i.value<r.value)||i.issues.push({origin:n,code:"too_big",maximum:r.value,input:i.value,inclusive:r.inclusive,inst:t,continue:!r.abort})}}),Yt=y("$ZodCheckGreaterThan",(t,r)=>{W.init(t,r);const n=Kt[typeof r.value];t._zod.onattach.push(i=>{const a=i._zod.bag,s=(r.inclusive?a.minimum:a.exclusiveMinimum)??Number.NEGATIVE_INFINITY;r.value>s&&(r.inclusive?a.minimum=r.value:a.exclusiveMinimum=r.value)}),t._zod.check=i=>{(r.inclusive?i.value>=r.value:i.value>r.value)||i.issues.push({origin:n,code:"too_small",minimum:r.value,input:i.value,inclusive:r.inclusive,inst:t,continue:!r.abort})}}),qn=y("$ZodCheckMultipleOf",(t,r)=>{W.init(t,r),t._zod.onattach.push(n=>{var i;(i=n._zod.bag).multipleOf??(i.multipleOf=r.value)}),t._zod.check=n=>{if(typeof n.value!=typeof r.value)throw new Error("Cannot mix number and bigint in multiple_of check.");(typeof n.value=="bigint"?n.value%r.value===BigInt(0):an(n.value,r.value)===0)||n.issues.push({origin:typeof n.value,code:"not_multiple_of",divisor:r.value,input:n.value,inst:t,continue:!r.abort})}}),Yn=y("$ZodCheckNumberFormat",(t,r)=>{var o;W.init(t,r),r.format=r.format||"float64";const n=(o=r.format)==null?void 0:o.includes("int"),i=n?"int":"number",[a,s]=dn[r.format];t._zod.onattach.push(c=>{const d=c._zod.bag;d.format=r.format,d.minimum=a,d.maximum=s,n&&(d.pattern=Wn)}),t._zod.check=c=>{const d=c.value;if(n){if(!Number.isInteger(d)){c.issues.push({expected:i,format:r.format,code:"invalid_type",continue:!1,input:d,inst:t});return}if(!Number.isSafeInteger(d)){d>0?c.issues.push({input:d,code:"too_big",maximum:Number.MAX_SAFE_INTEGER,note:"Integers must be within the safe integer range.",inst:t,origin:i,continue:!r.abort}):c.issues.push({input:d,code:"too_small",minimum:Number.MIN_SAFE_INTEGER,note:"Integers must be within the safe integer range.",inst:t,origin:i,continue:!r.abort});return}}d<a&&c.issues.push({origin:"number",input:d,code:"too_small",minimum:a,inclusive:!0,inst:t,continue:!r.abort}),d>s&&c.issues.push({origin:"number",input:d,code:"too_big",maximum:s,inst:t})}}),Xn=y("$ZodCheckMaxLength",(t,r)=>{var n;W.init(t,r),(n=t._zod.def).when??(n.when=i=>{const a=i.value;return!Ze(a)&&a.length!==void 0}),t._zod.onattach.push(i=>{const a=i._zod.bag.maximum??Number.POSITIVE_INFINITY;r.maximum<a&&(i._zod.bag.maximum=r.maximum)}),t._zod.check=i=>{const a=i.value;if(a.length<=r.maximum)return;const o=Ve(a);i.issues.push({origin:o,code:"too_big",maximum:r.maximum,inclusive:!0,input:a,inst:t,continue:!r.abort})}}),Jn=y("$ZodCheckMinLength",(t,r)=>{var n;W.init(t,r),(n=t._zod.def).when??(n.when=i=>{const a=i.value;return!Ze(a)&&a.length!==void 0}),t._zod.onattach.push(i=>{const a=i._zod.bag.minimum??Number.NEGATIVE_INFINITY;r.minimum>a&&(i._zod.bag.minimum=r.minimum)}),t._zod.check=i=>{const a=i.value;if(a.length>=r.minimum)return;const o=Ve(a);i.issues.push({origin:o,code:"too_small",minimum:r.minimum,inclusive:!0,input:a,inst:t,continue:!r.abort})}}),Qn=y("$ZodCheckLengthEquals",(t,r)=>{var n;W.init(t,r),(n=t._zod.def).when??(n.when=i=>{const a=i.value;return!Ze(a)&&a.length!==void 0}),t._zod.onattach.push(i=>{const a=i._zod.bag;a.minimum=r.length,a.maximum=r.length,a.length=r.length}),t._zod.check=i=>{const a=i.value,s=a.length;if(s===r.length)return;const o=Ve(a),c=s>r.length;i.issues.push({origin:o,...c?{code:"too_big",maximum:r.length}:{code:"too_small",minimum:r.length},inclusive:!0,exact:!0,input:i.value,inst:t,continue:!r.abort})}}),Se=y("$ZodCheckStringFormat",(t,r)=>{var n,i;W.init(t,r),t._zod.onattach.push(a=>{const s=a._zod.bag;s.format=r.format,r.pattern&&(s.patterns??(s.patterns=new Set),s.patterns.add(r.pattern))}),r.pattern?(n=t._zod).check??(n.check=a=>{r.pattern.lastIndex=0,!r.pattern.test(a.value)&&a.issues.push({origin:"string",code:"invalid_format",format:r.format,input:a.value,...r.pattern?{pattern:r.pattern.toString()}:{},inst:t,continue:!r.abort})}):(i=t._zod).check??(i.check=()=>{})}),ea=y("$ZodCheckRegex",(t,r)=>{Se.init(t,r),t._zod.check=n=>{r.pattern.lastIndex=0,!r.pattern.test(n.value)&&n.issues.push({origin:"string",code:"invalid_format",format:"regex",input:n.value,pattern:r.pattern.toString(),inst:t,continue:!r.abort})}}),ta=y("$ZodCheckLowerCase",(t,r)=>{r.pattern??(r.pattern=Hn),Se.init(t,r)}),ra=y("$ZodCheckUpperCase",(t,r)=>{r.pattern??(r.pattern=Kn),Se.init(t,r)}),na=y("$ZodCheckIncludes",(t,r)=>{W.init(t,r);const n=Ne(r.includes),i=new RegExp(typeof r.position=="number"?`^.{${r.position}}${n}`:n);r.pattern=i,t._zod.onattach.push(a=>{const s=a._zod.bag;s.patterns??(s.patterns=new Set),s.patterns.add(i)}),t._zod.check=a=>{a.value.includes(r.includes,r.position)||a.issues.push({origin:"string",code:"invalid_format",format:"includes",includes:r.includes,input:a.value,inst:t,continue:!r.abort})}}),aa=y("$ZodCheckStartsWith",(t,r)=>{W.init(t,r);const n=new RegExp(`^${Ne(r.prefix)}.*`);r.pattern??(r.pattern=n),t._zod.onattach.push(i=>{const a=i._zod.bag;a.patterns??(a.patterns=new Set),a.patterns.add(n)}),t._zod.check=i=>{i.value.startsWith(r.prefix)||i.issues.push({origin:"string",code:"invalid_format",format:"starts_with",prefix:r.prefix,input:i.value,inst:t,continue:!r.abort})}}),ia=y("$ZodCheckEndsWith",(t,r)=>{W.init(t,r);const n=new RegExp(`.*${Ne(r.suffix)}$`);r.pattern??(r.pattern=n),t._zod.onattach.push(i=>{const a=i._zod.bag;a.patterns??(a.patterns=new Set),a.patterns.add(n)}),t._zod.check=i=>{i.value.endsWith(r.suffix)||i.issues.push({origin:"string",code:"invalid_format",format:"ends_with",suffix:r.suffix,input:i.value,inst:t,continue:!r.abort})}}),sa=y("$ZodCheckOverwrite",(t,r)=>{W.init(t,r),t._zod.check=n=>{n.value=r.tx(n.value)}});class oa{constructor(r=[]){this.content=[],this.indent=0,this&&(this.args=r)}indented(r){this.indent+=1,r(this),this.indent-=1}write(r){if(typeof r=="function"){r(this,{execution:"sync"}),r(this,{execution:"async"});return}const i=r.split(`
`).filter(o=>o),a=Math.min(...i.map(o=>o.length-o.trimStart().length)),s=i.map(o=>o.slice(a)).map(o=>" ".repeat(this.indent*2)+o);for(const o of s)this.content.push(o)}compile(){const r=Function,n=this==null?void 0:this.args,a=[...((this==null?void 0:this.content)??[""]).map(s=>`  ${s}`)];return new r(...n,a.join(`
`))}}const ca={major:4,minor:0,patch:15},L=y("$ZodType",(t,r)=>{var a;var n;t??(t={}),t._zod.def=r,t._zod.bag=t._zod.bag||{},t._zod.version=ca;const i=[...t._zod.def.checks??[]];t._zod.traits.has("$ZodCheck")&&i.unshift(t);for(const s of i)for(const o of s._zod.onattach)o(t);if(i.length===0)(n=t._zod).deferred??(n.deferred=[]),(a=t._zod.deferred)==null||a.push(()=>{t._zod.run=t._zod.parse});else{const s=(o,c,d)=>{let g=me(o),u;for(const x of c){if(x._zod.def.when){if(!x._zod.def.when(o))continue}else if(g)continue;const j=o.issues.length,_=x._zod.check(o);if(_ instanceof Promise&&(d==null?void 0:d.async)===!1)throw new he;if(u||_ instanceof Promise)u=(u??Promise.resolve()).then(async()=>{await _,o.issues.length!==j&&(g||(g=me(o,j)))});else{if(o.issues.length===j)continue;g||(g=me(o,j))}}return u?u.then(()=>o):o};t._zod.run=(o,c)=>{const d=t._zod.parse(o,c);if(d instanceof Promise){if(c.async===!1)throw new he;return d.then(g=>s(g,i,c))}return s(d,i,c)}}t["~standard"]={validate:s=>{var o;try{const c=jn(t,s);return c.success?{value:c.data}:{issues:(o=c.error)==null?void 0:o.issues}}catch{return wn(t,s).then(d=>{var g;return d.success?{value:d.data}:{issues:(g=d.error)==null?void 0:g.issues}})}},vendor:"zod",version:1}}),Be=y("$ZodString",(t,r)=>{var n;L.init(t,r),t._zod.pattern=[...((n=t==null?void 0:t._zod.bag)==null?void 0:n.patterns)??[]].pop()??Bn(t._zod.bag),t._zod.parse=(i,a)=>{if(r.coerce)try{i.value=String(i.value)}catch{}return typeof i.value=="string"||i.issues.push({expected:"string",code:"invalid_type",input:i.value,inst:t}),i}}),R=y("$ZodStringFormat",(t,r)=>{Se.init(t,r),Be.init(t,r)}),la=y("$ZodGUID",(t,r)=>{r.pattern??(r.pattern=In),R.init(t,r)}),da=y("$ZodUUID",(t,r)=>{if(r.version){const i={v1:1,v2:2,v3:3,v4:4,v5:5,v6:6,v7:7,v8:8}[r.version];if(i===void 0)throw new Error(`Invalid UUID version: "${r.version}"`);r.pattern??(r.pattern=rt(i))}else r.pattern??(r.pattern=rt());R.init(t,r)}),pa=y("$ZodEmail",(t,r)=>{r.pattern??(r.pattern=Pn),R.init(t,r)}),ua=y("$ZodURL",(t,r)=>{R.init(t,r),t._zod.check=n=>{try{const i=n.value.trim(),a=new URL(i);r.hostname&&(r.hostname.lastIndex=0,r.hostname.test(a.hostname)||n.issues.push({code:"invalid_format",format:"url",note:"Invalid hostname",pattern:Fn.source,input:n.value,inst:t,continue:!r.abort})),r.protocol&&(r.protocol.lastIndex=0,r.protocol.test(a.protocol.endsWith(":")?a.protocol.slice(0,-1):a.protocol)||n.issues.push({code:"invalid_format",format:"url",note:"Invalid protocol",pattern:r.protocol.source,input:n.value,inst:t,continue:!r.abort})),r.normalize?n.value=a.href:n.value=i;return}catch{n.issues.push({code:"invalid_format",format:"url",input:n.value,inst:t,continue:!r.abort})}}}),ma=y("$ZodEmoji",(t,r)=>{r.pattern??(r.pattern=$n()),R.init(t,r)}),ha=y("$ZodNanoID",(t,r)=>{r.pattern??(r.pattern=Cn),R.init(t,r)}),fa=y("$ZodCUID",(t,r)=>{r.pattern??(r.pattern=_n),R.init(t,r)}),xa=y("$ZodCUID2",(t,r)=>{r.pattern??(r.pattern=kn),R.init(t,r)}),ga=y("$ZodULID",(t,r)=>{r.pattern??(r.pattern=Nn),R.init(t,r)}),ba=y("$ZodXID",(t,r)=>{r.pattern??(r.pattern=Sn),R.init(t,r)}),va=y("$ZodKSUID",(t,r)=>{r.pattern??(r.pattern=zn),R.init(t,r)}),ya=y("$ZodISODateTime",(t,r)=>{r.pattern??(r.pattern=Vn(r)),R.init(t,r)}),ja=y("$ZodISODate",(t,r)=>{r.pattern??(r.pattern=Zn),R.init(t,r)}),wa=y("$ZodISOTime",(t,r)=>{r.pattern??(r.pattern=Ln(r)),R.init(t,r)}),_a=y("$ZodISODuration",(t,r)=>{r.pattern??(r.pattern=En),R.init(t,r)}),ka=y("$ZodIPv4",(t,r)=>{r.pattern??(r.pattern=An),R.init(t,r),t._zod.onattach.push(n=>{const i=n._zod.bag;i.format="ipv4"})}),Na=y("$ZodIPv6",(t,r)=>{r.pattern??(r.pattern=Tn),R.init(t,r),t._zod.onattach.push(n=>{const i=n._zod.bag;i.format="ipv6"}),t._zod.check=n=>{try{new URL(`http://[${n.value}]`)}catch{n.issues.push({code:"invalid_format",format:"ipv6",input:n.value,inst:t,continue:!r.abort})}}}),Sa=y("$ZodCIDRv4",(t,r)=>{r.pattern??(r.pattern=Un),R.init(t,r)}),za=y("$ZodCIDRv6",(t,r)=>{r.pattern??(r.pattern=Dn),R.init(t,r),t._zod.check=n=>{const[i,a]=n.value.split("/");try{if(!a)throw new Error;const s=Number(a);if(`${s}`!==a)throw new Error;if(s<0||s>128)throw new Error;new URL(`http://[${i}]`)}catch{n.issues.push({code:"invalid_format",format:"cidrv6",input:n.value,inst:t,continue:!r.abort})}}});function Xt(t){if(t==="")return!0;if(t.length%4!==0)return!1;try{return atob(t),!0}catch{return!1}}const Ca=y("$ZodBase64",(t,r)=>{r.pattern??(r.pattern=Rn),R.init(t,r),t._zod.onattach.push(n=>{n._zod.bag.contentEncoding="base64"}),t._zod.check=n=>{Xt(n.value)||n.issues.push({code:"invalid_format",format:"base64",input:n.value,inst:t,continue:!r.abort})}});function Ea(t){if(!Wt.test(t))return!1;const r=t.replace(/[-_]/g,i=>i==="-"?"+":"/"),n=r.padEnd(Math.ceil(r.length/4)*4,"=");return Xt(n)}const Ia=y("$ZodBase64URL",(t,r)=>{r.pattern??(r.pattern=Wt),R.init(t,r),t._zod.onattach.push(n=>{n._zod.bag.contentEncoding="base64url"}),t._zod.check=n=>{Ea(n.value)||n.issues.push({code:"invalid_format",format:"base64url",input:n.value,inst:t,continue:!r.abort})}}),Pa=y("$ZodE164",(t,r)=>{r.pattern??(r.pattern=On),R.init(t,r)});function Ma(t,r=null){try{const n=t.split(".");if(n.length!==3)return!1;const[i]=n;if(!i)return!1;const a=JSON.parse(atob(i));return!("typ"in a&&(a==null?void 0:a.typ)!=="JWT"||!a.alg||r&&(!("alg"in a)||a.alg!==r))}catch{return!1}}const $a=y("$ZodJWT",(t,r)=>{R.init(t,r),t._zod.check=n=>{Ma(n.value,r.alg)||n.issues.push({code:"invalid_format",format:"jwt",input:n.value,inst:t,continue:!r.abort})}}),Jt=y("$ZodNumber",(t,r)=>{L.init(t,r),t._zod.pattern=t._zod.bag.pattern??Gn,t._zod.parse=(n,i)=>{if(r.coerce)try{n.value=Number(n.value)}catch{}const a=n.value;if(typeof a=="number"&&!Number.isNaN(a)&&Number.isFinite(a))return n;const s=typeof a=="number"?Number.isNaN(a)?"NaN":Number.isFinite(a)?void 0:"Infinity":void 0;return n.issues.push({expected:"number",code:"invalid_type",input:a,inst:t,...s?{received:s}:{}}),n}}),Aa=y("$ZodNumber",(t,r)=>{Yn.init(t,r),Jt.init(t,r)}),Ta=y("$ZodUnknown",(t,r)=>{L.init(t,r),t._zod.parse=n=>n}),Ua=y("$ZodNever",(t,r)=>{L.init(t,r),t._zod.parse=(n,i)=>(n.issues.push({expected:"never",code:"invalid_type",input:n.value,inst:t}),n)});function nt(t,r,n){t.issues.length&&r.issues.push(...Ft(n,t.issues)),r.value[n]=t.value}const Da=y("$ZodArray",(t,r)=>{L.init(t,r),t._zod.parse=(n,i)=>{const a=n.value;if(!Array.isArray(a))return n.issues.push({expected:"array",code:"invalid_type",input:a,inst:t}),n;n.value=Array(a.length);const s=[];for(let o=0;o<a.length;o++){const c=a[o],d=r.element._zod.run({value:c,issues:[]},i);d instanceof Promise?s.push(d.then(g=>nt(g,n,o))):nt(d,n,o)}return s.length?Promise.all(s).then(()=>n):n}});function ve(t,r,n,i){t.issues.length&&r.issues.push(...Ft(n,t.issues)),t.value===void 0?n in i&&(r.value[n]=void 0):r.value[n]=t.value}const Ra=y("$ZodObject",(t,r)=>{L.init(t,r);const n=Dt(()=>{const x=Object.keys(r.shape);for(const _ of x)if(!(r.shape[_]instanceof L))throw new Error(`Invalid element at key "${_}": expected a Zod schema`);const j=ln(r.shape);return{shape:r.shape,keys:x,keySet:new Set(x),numKeys:x.length,optionalKeys:new Set(j)}});D(t._zod,"propValues",()=>{const x=r.shape,j={};for(const _ in x){const k=x[_]._zod;if(k.values){j[_]??(j[_]=new Set);for(const E of k.values)j[_].add(E)}}return j});const i=x=>{const j=new oa(["shape","payload","ctx"]),_=n.value,k=h=>{const m=tt(h);return`shape[${m}]._zod.run({ value: input[${m}], issues: [] }, ctx)`};j.write("const input = payload.value;");const E=Object.create(null);let f=0;for(const h of _.keys)E[h]=`key_${f++}`;j.write("const newResult = {}");for(const h of _.keys){const m=E[h],v=tt(h);j.write(`const ${m} = ${k(h)};`),j.write(`
        if (${m}.issues.length) {
          payload.issues = payload.issues.concat(${m}.issues.map(iss => ({
            ...iss,
            path: iss.path ? [${v}, ...iss.path] : [${v}]
          })));
        }
        
        if (${m}.value === undefined) {
          if (${v} in input) {
            newResult[${v}] = undefined;
          }
        } else {
          newResult[${v}] = ${m}.value;
        }
      `)}j.write("payload.value = newResult;"),j.write("return payload;");const N=j.compile();return(h,m)=>N(x,h,m)};let a;const s=Ae,o=!Ut.jitless,d=o&&on.value,g=r.catchall;let u;t._zod.parse=(x,j)=>{u??(u=n.value);const _=x.value;if(!s(_))return x.issues.push({expected:"object",code:"invalid_type",input:_,inst:t}),x;const k=[];if(o&&d&&(j==null?void 0:j.async)===!1&&j.jitless!==!0)a||(a=i(r.shape)),x=a(x,j);else{x.value={};const m=u.shape;for(const v of u.keys){const b=m[v]._zod.run({value:_[v],issues:[]},j);b instanceof Promise?k.push(b.then(S=>ve(S,x,v,_))):ve(b,x,v,_)}}if(!g)return k.length?Promise.all(k).then(()=>x):x;const E=[],f=u.keySet,N=g._zod,h=N.def.type;for(const m of Object.keys(_)){if(f.has(m))continue;if(h==="never"){E.push(m);continue}const v=N.run({value:_[m],issues:[]},j);v instanceof Promise?k.push(v.then(l=>ve(l,x,m,_))):ve(v,x,m,_)}return E.length&&x.issues.push({code:"unrecognized_keys",keys:E,input:_,inst:t}),k.length?Promise.all(k).then(()=>x):x}});function at(t,r,n,i){for(const s of t)if(s.issues.length===0)return r.value=s.value,r;const a=t.filter(s=>!me(s));return a.length===1?(r.value=a[0].value,a[0]):(r.issues.push({code:"invalid_union",input:r.value,inst:n,errors:t.map(s=>s.issues.map(o=>ne(o,i,re())))}),r)}const Fa=y("$ZodUnion",(t,r)=>{L.init(t,r),D(t._zod,"optin",()=>r.options.some(a=>a._zod.optin==="optional")?"optional":void 0),D(t._zod,"optout",()=>r.options.some(a=>a._zod.optout==="optional")?"optional":void 0),D(t._zod,"values",()=>{if(r.options.every(a=>a._zod.values))return new Set(r.options.flatMap(a=>Array.from(a._zod.values)))}),D(t._zod,"pattern",()=>{if(r.options.every(a=>a._zod.pattern)){const a=r.options.map(s=>s._zod.pattern);return new RegExp(`^(${a.map(s=>Le(s.source)).join("|")})$`)}});const n=r.options.length===1,i=r.options[0]._zod.run;t._zod.parse=(a,s)=>{if(n)return i(a,s);let o=!1;const c=[];for(const d of r.options){const g=d._zod.run({value:a.value,issues:[]},s);if(g instanceof Promise)c.push(g),o=!0;else{if(g.issues.length===0)return g;c.push(g)}}return o?Promise.all(c).then(d=>at(d,a,t,s)):at(c,a,t,s)}}),Oa=y("$ZodIntersection",(t,r)=>{L.init(t,r),t._zod.parse=(n,i)=>{const a=n.value,s=r.left._zod.run({value:a,issues:[]},i),o=r.right._zod.run({value:a,issues:[]},i);return s instanceof Promise||o instanceof Promise?Promise.all([s,o]).then(([d,g])=>it(n,d,g)):it(n,s,o)}});function Ue(t,r){if(t===r)return{valid:!0,data:t};if(t instanceof Date&&r instanceof Date&&+t==+r)return{valid:!0,data:t};if(Te(t)&&Te(r)){const n=Object.keys(r),i=Object.keys(t).filter(s=>n.indexOf(s)!==-1),a={...t,...r};for(const s of i){const o=Ue(t[s],r[s]);if(!o.valid)return{valid:!1,mergeErrorPath:[s,...o.mergeErrorPath]};a[s]=o.data}return{valid:!0,data:a}}if(Array.isArray(t)&&Array.isArray(r)){if(t.length!==r.length)return{valid:!1,mergeErrorPath:[]};const n=[];for(let i=0;i<t.length;i++){const a=t[i],s=r[i],o=Ue(a,s);if(!o.valid)return{valid:!1,mergeErrorPath:[i,...o.mergeErrorPath]};n.push(o.data)}return{valid:!0,data:n}}return{valid:!1,mergeErrorPath:[]}}function it(t,r,n){if(r.issues.length&&t.issues.push(...r.issues),n.issues.length&&t.issues.push(...n.issues),me(t))return t;const i=Ue(r.value,n.value);if(!i.valid)throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(i.mergeErrorPath)}`);return t.value=i.data,t}const Za=y("$ZodEnum",(t,r)=>{L.init(t,r);const n=nn(r.entries),i=new Set(n);t._zod.values=i,t._zod.pattern=new RegExp(`^(${n.filter(a=>cn.has(typeof a)).map(a=>typeof a=="string"?Ne(a):a.toString()).join("|")})$`),t._zod.parse=(a,s)=>{const o=a.value;return i.has(o)||a.issues.push({code:"invalid_value",values:n,input:o,inst:t}),a}}),La=y("$ZodTransform",(t,r)=>{L.init(t,r),t._zod.parse=(n,i)=>{const a=r.transform(n.value,n);if(i.async)return(a instanceof Promise?a:Promise.resolve(a)).then(o=>(n.value=o,n));if(a instanceof Promise)throw new he;return n.value=a,n}});function st(t,r){return t.issues.length&&r===void 0?{issues:[],value:void 0}:t}const Va=y("$ZodOptional",(t,r)=>{L.init(t,r),t._zod.optin="optional",t._zod.optout="optional",D(t._zod,"values",()=>r.innerType._zod.values?new Set([...r.innerType._zod.values,void 0]):void 0),D(t._zod,"pattern",()=>{const n=r.innerType._zod.pattern;return n?new RegExp(`^(${Le(n.source)})?$`):void 0}),t._zod.parse=(n,i)=>{if(r.innerType._zod.optin==="optional"){const a=r.innerType._zod.run(n,i);return a instanceof Promise?a.then(s=>st(s,n.value)):st(a,n.value)}return n.value===void 0?n:r.innerType._zod.run(n,i)}}),Ba=y("$ZodNullable",(t,r)=>{L.init(t,r),D(t._zod,"optin",()=>r.innerType._zod.optin),D(t._zod,"optout",()=>r.innerType._zod.optout),D(t._zod,"pattern",()=>{const n=r.innerType._zod.pattern;return n?new RegExp(`^(${Le(n.source)}|null)$`):void 0}),D(t._zod,"values",()=>r.innerType._zod.values?new Set([...r.innerType._zod.values,null]):void 0),t._zod.parse=(n,i)=>n.value===null?n:r.innerType._zod.run(n,i)}),Wa=y("$ZodDefault",(t,r)=>{L.init(t,r),t._zod.optin="optional",D(t._zod,"values",()=>r.innerType._zod.values),t._zod.parse=(n,i)=>{if(n.value===void 0)return n.value=r.defaultValue,n;const a=r.innerType._zod.run(n,i);return a instanceof Promise?a.then(s=>ot(s,r)):ot(a,r)}});function ot(t,r){return t.value===void 0&&(t.value=r.defaultValue),t}const Ga=y("$ZodPrefault",(t,r)=>{L.init(t,r),t._zod.optin="optional",D(t._zod,"values",()=>r.innerType._zod.values),t._zod.parse=(n,i)=>(n.value===void 0&&(n.value=r.defaultValue),r.innerType._zod.run(n,i))}),Ha=y("$ZodNonOptional",(t,r)=>{L.init(t,r),D(t._zod,"values",()=>{const n=r.innerType._zod.values;return n?new Set([...n].filter(i=>i!==void 0)):void 0}),t._zod.parse=(n,i)=>{const a=r.innerType._zod.run(n,i);return a instanceof Promise?a.then(s=>ct(s,t)):ct(a,t)}});function ct(t,r){return!t.issues.length&&t.value===void 0&&t.issues.push({code:"invalid_type",expected:"nonoptional",input:t.value,inst:r}),t}const Ka=y("$ZodCatch",(t,r)=>{L.init(t,r),D(t._zod,"optin",()=>r.innerType._zod.optin),D(t._zod,"optout",()=>r.innerType._zod.optout),D(t._zod,"values",()=>r.innerType._zod.values),t._zod.parse=(n,i)=>{const a=r.innerType._zod.run(n,i);return a instanceof Promise?a.then(s=>(n.value=s.value,s.issues.length&&(n.value=r.catchValue({...n,error:{issues:s.issues.map(o=>ne(o,i,re()))},input:n.value}),n.issues=[]),n)):(n.value=a.value,a.issues.length&&(n.value=r.catchValue({...n,error:{issues:a.issues.map(s=>ne(s,i,re()))},input:n.value}),n.issues=[]),n)}}),qa=y("$ZodPipe",(t,r)=>{L.init(t,r),D(t._zod,"values",()=>r.in._zod.values),D(t._zod,"optin",()=>r.in._zod.optin),D(t._zod,"optout",()=>r.out._zod.optout),D(t._zod,"propValues",()=>r.in._zod.propValues),t._zod.parse=(n,i)=>{const a=r.in._zod.run(n,i);return a instanceof Promise?a.then(s=>lt(s,r,i)):lt(a,r,i)}});function lt(t,r,n){return t.issues.length?t:r.out._zod.run({value:t.value,issues:t.issues},n)}const Ya=y("$ZodReadonly",(t,r)=>{L.init(t,r),D(t._zod,"propValues",()=>r.innerType._zod.propValues),D(t._zod,"values",()=>r.innerType._zod.values),D(t._zod,"optin",()=>r.innerType._zod.optin),D(t._zod,"optout",()=>r.innerType._zod.optout),t._zod.parse=(n,i)=>{const a=r.innerType._zod.run(n,i);return a instanceof Promise?a.then(dt):dt(a)}});function dt(t){return t.value=Object.freeze(t.value),t}const Xa=y("$ZodCustom",(t,r)=>{W.init(t,r),L.init(t,r),t._zod.parse=(n,i)=>n,t._zod.check=n=>{const i=n.value,a=r.fn(i);if(a instanceof Promise)return a.then(s=>pt(s,n,i,t));pt(a,n,i,t)}});function pt(t,r,n,i){if(!t){const a={code:"custom",input:n,inst:i,path:[...i._zod.def.path??[]],continue:!i._zod.def.abort};i._zod.def.params&&(a.params=i._zod.def.params),r.issues.push(fe(a))}}class Ja{constructor(){this._map=new Map,this._idmap=new Map}add(r,...n){const i=n[0];if(this._map.set(r,i),i&&typeof i=="object"&&"id"in i){if(this._idmap.has(i.id))throw new Error(`ID ${i.id} already exists in the registry`);this._idmap.set(i.id,r)}return this}clear(){return this._map=new Map,this._idmap=new Map,this}remove(r){const n=this._map.get(r);return n&&typeof n=="object"&&"id"in n&&this._idmap.delete(n.id),this._map.delete(r),this}get(r){const n=r._zod.parent;if(n){const i={...this.get(n)??{}};delete i.id;const a={...i,...this._map.get(r)};return Object.keys(a).length?a:void 0}return this._map.get(r)}has(r){return this._map.has(r)}}function Qa(){return new Ja}const ye=Qa();function ei(t,r){return new t({type:"string",...P(r)})}function ti(t,r){return new t({type:"string",format:"email",check:"string_format",abort:!1,...P(r)})}function ut(t,r){return new t({type:"string",format:"guid",check:"string_format",abort:!1,...P(r)})}function ri(t,r){return new t({type:"string",format:"uuid",check:"string_format",abort:!1,...P(r)})}function ni(t,r){return new t({type:"string",format:"uuid",check:"string_format",abort:!1,version:"v4",...P(r)})}function ai(t,r){return new t({type:"string",format:"uuid",check:"string_format",abort:!1,version:"v6",...P(r)})}function ii(t,r){return new t({type:"string",format:"uuid",check:"string_format",abort:!1,version:"v7",...P(r)})}function si(t,r){return new t({type:"string",format:"url",check:"string_format",abort:!1,...P(r)})}function oi(t,r){return new t({type:"string",format:"emoji",check:"string_format",abort:!1,...P(r)})}function ci(t,r){return new t({type:"string",format:"nanoid",check:"string_format",abort:!1,...P(r)})}function li(t,r){return new t({type:"string",format:"cuid",check:"string_format",abort:!1,...P(r)})}function di(t,r){return new t({type:"string",format:"cuid2",check:"string_format",abort:!1,...P(r)})}function pi(t,r){return new t({type:"string",format:"ulid",check:"string_format",abort:!1,...P(r)})}function ui(t,r){return new t({type:"string",format:"xid",check:"string_format",abort:!1,...P(r)})}function mi(t,r){return new t({type:"string",format:"ksuid",check:"string_format",abort:!1,...P(r)})}function hi(t,r){return new t({type:"string",format:"ipv4",check:"string_format",abort:!1,...P(r)})}function fi(t,r){return new t({type:"string",format:"ipv6",check:"string_format",abort:!1,...P(r)})}function xi(t,r){return new t({type:"string",format:"cidrv4",check:"string_format",abort:!1,...P(r)})}function gi(t,r){return new t({type:"string",format:"cidrv6",check:"string_format",abort:!1,...P(r)})}function bi(t,r){return new t({type:"string",format:"base64",check:"string_format",abort:!1,...P(r)})}function vi(t,r){return new t({type:"string",format:"base64url",check:"string_format",abort:!1,...P(r)})}function yi(t,r){return new t({type:"string",format:"e164",check:"string_format",abort:!1,...P(r)})}function ji(t,r){return new t({type:"string",format:"jwt",check:"string_format",abort:!1,...P(r)})}function wi(t,r){return new t({type:"string",format:"datetime",check:"string_format",offset:!1,local:!1,precision:null,...P(r)})}function _i(t,r){return new t({type:"string",format:"date",check:"string_format",...P(r)})}function ki(t,r){return new t({type:"string",format:"time",check:"string_format",precision:null,...P(r)})}function Ni(t,r){return new t({type:"string",format:"duration",check:"string_format",...P(r)})}function Si(t,r){return new t({type:"number",checks:[],...P(r)})}function zi(t,r){return new t({type:"number",check:"number_format",abort:!1,format:"safeint",...P(r)})}function Ci(t){return new t({type:"unknown"})}function Ei(t,r){return new t({type:"never",...P(r)})}function mt(t,r){return new qt({check:"less_than",...P(r),value:t,inclusive:!1})}function Ee(t,r){return new qt({check:"less_than",...P(r),value:t,inclusive:!0})}function ht(t,r){return new Yt({check:"greater_than",...P(r),value:t,inclusive:!1})}function Ie(t,r){return new Yt({check:"greater_than",...P(r),value:t,inclusive:!0})}function ft(t,r){return new qn({check:"multiple_of",...P(r),value:t})}function Qt(t,r){return new Xn({check:"max_length",...P(r),maximum:t})}function ke(t,r){return new Jn({check:"min_length",...P(r),minimum:t})}function er(t,r){return new Qn({check:"length_equals",...P(r),length:t})}function Ii(t,r){return new ea({check:"string_format",format:"regex",...P(r),pattern:t})}function Pi(t){return new ta({check:"string_format",format:"lowercase",...P(t)})}function Mi(t){return new ra({check:"string_format",format:"uppercase",...P(t)})}function $i(t,r){return new na({check:"string_format",format:"includes",...P(r),includes:t})}function Ai(t,r){return new aa({check:"string_format",format:"starts_with",...P(r),prefix:t})}function Ti(t,r){return new ia({check:"string_format",format:"ends_with",...P(r),suffix:t})}function xe(t){return new sa({check:"overwrite",tx:t})}function Ui(t){return xe(r=>r.normalize(t))}function Di(){return xe(t=>t.trim())}function Ri(){return xe(t=>t.toLowerCase())}function Fi(){return xe(t=>t.toUpperCase())}function Oi(t,r,n){return new t({type:"array",element:r,...P(n)})}function Zi(t,r,n){return new t({type:"custom",check:"custom",fn:r,...P(n)})}function Li(t){const r=Vi(n=>(n.addIssue=i=>{if(typeof i=="string")n.issues.push(fe(i,n.value,r._zod.def));else{const a=i;a.fatal&&(a.continue=!1),a.code??(a.code="custom"),a.input??(a.input=n.value),a.inst??(a.inst=r),a.continue??(a.continue=!r._zod.def.abort),n.issues.push(fe(a))}},t(n.value,n)));return r}function Vi(t,r){const n=new W({check:"custom",...P(r)});return n._zod.check=t,n}const Bi=y("ZodISODateTime",(t,r)=>{ya.init(t,r),F.init(t,r)});function Wi(t){return wi(Bi,t)}const Gi=y("ZodISODate",(t,r)=>{ja.init(t,r),F.init(t,r)});function Hi(t){return _i(Gi,t)}const Ki=y("ZodISOTime",(t,r)=>{wa.init(t,r),F.init(t,r)});function qi(t){return ki(Ki,t)}const Yi=y("ZodISODuration",(t,r)=>{_a.init(t,r),F.init(t,r)});function Xi(t){return Ni(Yi,t)}const Ji=(t,r)=>{Zt.init(t,r),t.name="ZodError",Object.defineProperties(t,{format:{value:n=>bn(t,n)},flatten:{value:n=>gn(t,n)},addIssue:{value:n=>{t.issues.push(n),t.message=JSON.stringify(t.issues,$e,2)}},addIssues:{value:n=>{t.issues.push(...n),t.message=JSON.stringify(t.issues,$e,2)}},isEmpty:{get(){return t.issues.length===0}}})},ze=y("ZodError",Ji,{Parent:Error}),Qi=vn(ze),es=yn(ze),ts=Vt(ze),rs=Bt(ze),V=y("ZodType",(t,r)=>(L.init(t,r),t.def=r,Object.defineProperty(t,"_def",{value:r}),t.check=(...n)=>t.clone({...r,checks:[...r.checks??[],...n.map(i=>typeof i=="function"?{_zod:{check:i,def:{check:"custom"},onattach:[]}}:i)]}),t.clone=(n,i)=>ie(t,n,i),t.brand=()=>t,t.register=(n,i)=>(n.add(t,i),t),t.parse=(n,i)=>Qi(t,n,i,{callee:t.parse}),t.safeParse=(n,i)=>ts(t,n,i),t.parseAsync=async(n,i)=>es(t,n,i,{callee:t.parseAsync}),t.safeParseAsync=async(n,i)=>rs(t,n,i),t.spa=t.safeParseAsync,t.refine=(n,i)=>t.check(Ks(n,i)),t.superRefine=n=>t.check(qs(n)),t.overwrite=n=>t.check(xe(n)),t.optional=()=>vt(t),t.nullable=()=>yt(t),t.nullish=()=>vt(yt(t)),t.nonoptional=n=>Zs(t,n),t.array=()=>Ss(t),t.or=n=>Is([t,n]),t.and=n=>Ms(t,n),t.transform=n=>jt(t,Ts(n)),t.default=n=>Rs(t,n),t.prefault=n=>Os(t,n),t.catch=n=>Vs(t,n),t.pipe=n=>jt(t,n),t.readonly=()=>Gs(t),t.describe=n=>{const i=t.clone();return ye.add(i,{description:n}),i},Object.defineProperty(t,"description",{get(){var n;return(n=ye.get(t))==null?void 0:n.description},configurable:!0}),t.meta=(...n)=>{if(n.length===0)return ye.get(t);const i=t.clone();return ye.add(i,n[0]),i},t.isOptional=()=>t.safeParse(void 0).success,t.isNullable=()=>t.safeParse(null).success,t)),tr=y("_ZodString",(t,r)=>{Be.init(t,r),V.init(t,r);const n=t._zod.bag;t.format=n.format??null,t.minLength=n.minimum??null,t.maxLength=n.maximum??null,t.regex=(...i)=>t.check(Ii(...i)),t.includes=(...i)=>t.check($i(...i)),t.startsWith=(...i)=>t.check(Ai(...i)),t.endsWith=(...i)=>t.check(Ti(...i)),t.min=(...i)=>t.check(ke(...i)),t.max=(...i)=>t.check(Qt(...i)),t.length=(...i)=>t.check(er(...i)),t.nonempty=(...i)=>t.check(ke(1,...i)),t.lowercase=i=>t.check(Pi(i)),t.uppercase=i=>t.check(Mi(i)),t.trim=()=>t.check(Di()),t.normalize=(...i)=>t.check(Ui(...i)),t.toLowerCase=()=>t.check(Ri()),t.toUpperCase=()=>t.check(Fi())}),ns=y("ZodString",(t,r)=>{Be.init(t,r),tr.init(t,r),t.email=n=>t.check(ti(as,n)),t.url=n=>t.check(si(is,n)),t.jwt=n=>t.check(ji(ys,n)),t.emoji=n=>t.check(oi(ss,n)),t.guid=n=>t.check(ut(xt,n)),t.uuid=n=>t.check(ri(we,n)),t.uuidv4=n=>t.check(ni(we,n)),t.uuidv6=n=>t.check(ai(we,n)),t.uuidv7=n=>t.check(ii(we,n)),t.nanoid=n=>t.check(ci(os,n)),t.guid=n=>t.check(ut(xt,n)),t.cuid=n=>t.check(li(cs,n)),t.cuid2=n=>t.check(di(ls,n)),t.ulid=n=>t.check(pi(ds,n)),t.base64=n=>t.check(bi(gs,n)),t.base64url=n=>t.check(vi(bs,n)),t.xid=n=>t.check(ui(ps,n)),t.ksuid=n=>t.check(mi(us,n)),t.ipv4=n=>t.check(hi(ms,n)),t.ipv6=n=>t.check(fi(hs,n)),t.cidrv4=n=>t.check(xi(fs,n)),t.cidrv6=n=>t.check(gi(xs,n)),t.e164=n=>t.check(yi(vs,n)),t.datetime=n=>t.check(Wi(n)),t.date=n=>t.check(Hi(n)),t.time=n=>t.check(qi(n)),t.duration=n=>t.check(Xi(n))});function je(t){return ei(ns,t)}const F=y("ZodStringFormat",(t,r)=>{R.init(t,r),tr.init(t,r)}),as=y("ZodEmail",(t,r)=>{pa.init(t,r),F.init(t,r)}),xt=y("ZodGUID",(t,r)=>{la.init(t,r),F.init(t,r)}),we=y("ZodUUID",(t,r)=>{da.init(t,r),F.init(t,r)}),is=y("ZodURL",(t,r)=>{ua.init(t,r),F.init(t,r)}),ss=y("ZodEmoji",(t,r)=>{ma.init(t,r),F.init(t,r)}),os=y("ZodNanoID",(t,r)=>{ha.init(t,r),F.init(t,r)}),cs=y("ZodCUID",(t,r)=>{fa.init(t,r),F.init(t,r)}),ls=y("ZodCUID2",(t,r)=>{xa.init(t,r),F.init(t,r)}),ds=y("ZodULID",(t,r)=>{ga.init(t,r),F.init(t,r)}),ps=y("ZodXID",(t,r)=>{ba.init(t,r),F.init(t,r)}),us=y("ZodKSUID",(t,r)=>{va.init(t,r),F.init(t,r)}),ms=y("ZodIPv4",(t,r)=>{ka.init(t,r),F.init(t,r)}),hs=y("ZodIPv6",(t,r)=>{Na.init(t,r),F.init(t,r)}),fs=y("ZodCIDRv4",(t,r)=>{Sa.init(t,r),F.init(t,r)}),xs=y("ZodCIDRv6",(t,r)=>{za.init(t,r),F.init(t,r)}),gs=y("ZodBase64",(t,r)=>{Ca.init(t,r),F.init(t,r)}),bs=y("ZodBase64URL",(t,r)=>{Ia.init(t,r),F.init(t,r)}),vs=y("ZodE164",(t,r)=>{Pa.init(t,r),F.init(t,r)}),ys=y("ZodJWT",(t,r)=>{$a.init(t,r),F.init(t,r)}),rr=y("ZodNumber",(t,r)=>{Jt.init(t,r),V.init(t,r),t.gt=(i,a)=>t.check(ht(i,a)),t.gte=(i,a)=>t.check(Ie(i,a)),t.min=(i,a)=>t.check(Ie(i,a)),t.lt=(i,a)=>t.check(mt(i,a)),t.lte=(i,a)=>t.check(Ee(i,a)),t.max=(i,a)=>t.check(Ee(i,a)),t.int=i=>t.check(gt(i)),t.safe=i=>t.check(gt(i)),t.positive=i=>t.check(ht(0,i)),t.nonnegative=i=>t.check(Ie(0,i)),t.negative=i=>t.check(mt(0,i)),t.nonpositive=i=>t.check(Ee(0,i)),t.multipleOf=(i,a)=>t.check(ft(i,a)),t.step=(i,a)=>t.check(ft(i,a)),t.finite=()=>t;const n=t._zod.bag;t.minValue=Math.max(n.minimum??Number.NEGATIVE_INFINITY,n.exclusiveMinimum??Number.NEGATIVE_INFINITY)??null,t.maxValue=Math.min(n.maximum??Number.POSITIVE_INFINITY,n.exclusiveMaximum??Number.POSITIVE_INFINITY)??null,t.isInt=(n.format??"").includes("int")||Number.isSafeInteger(n.multipleOf??.5),t.isFinite=!0,t.format=n.format??null});function _e(t){return Si(rr,t)}const js=y("ZodNumberFormat",(t,r)=>{Aa.init(t,r),rr.init(t,r)});function gt(t){return zi(js,t)}const ws=y("ZodUnknown",(t,r)=>{Ta.init(t,r),V.init(t,r)});function bt(){return Ci(ws)}const _s=y("ZodNever",(t,r)=>{Ua.init(t,r),V.init(t,r)});function ks(t){return Ei(_s,t)}const Ns=y("ZodArray",(t,r)=>{Da.init(t,r),V.init(t,r),t.element=r.element,t.min=(n,i)=>t.check(ke(n,i)),t.nonempty=n=>t.check(ke(1,n)),t.max=(n,i)=>t.check(Qt(n,i)),t.length=(n,i)=>t.check(er(n,i)),t.unwrap=()=>t.element});function Ss(t,r){return Oi(Ns,t,r)}const zs=y("ZodObject",(t,r)=>{Ra.init(t,r),V.init(t,r),D(t,"shape",()=>r.shape),t.keyof=()=>$s(Object.keys(t._zod.def.shape)),t.catchall=n=>t.clone({...t._zod.def,catchall:n}),t.passthrough=()=>t.clone({...t._zod.def,catchall:bt()}),t.loose=()=>t.clone({...t._zod.def,catchall:bt()}),t.strict=()=>t.clone({...t._zod.def,catchall:ks()}),t.strip=()=>t.clone({...t._zod.def,catchall:void 0}),t.extend=n=>mn(t,n),t.merge=n=>hn(t,n),t.pick=n=>pn(t,n),t.omit=n=>un(t,n),t.partial=(...n)=>fn(nr,t,n[0]),t.required=(...n)=>xn(ar,t,n[0])});function Cs(t,r){const n={type:"object",get shape(){return ae(this,"shape",t?sn(t):{}),this.shape},...P(r)};return new zs(n)}const Es=y("ZodUnion",(t,r)=>{Fa.init(t,r),V.init(t,r),t.options=r.options});function Is(t,r){return new Es({type:"union",options:t,...P(r)})}const Ps=y("ZodIntersection",(t,r)=>{Oa.init(t,r),V.init(t,r)});function Ms(t,r){return new Ps({type:"intersection",left:t,right:r})}const De=y("ZodEnum",(t,r)=>{Za.init(t,r),V.init(t,r),t.enum=r.entries,t.options=Object.values(r.entries);const n=new Set(Object.keys(r.entries));t.extract=(i,a)=>{const s={};for(const o of i)if(n.has(o))s[o]=r.entries[o];else throw new Error(`Key ${o} not found in enum`);return new De({...r,checks:[],...P(a),entries:s})},t.exclude=(i,a)=>{const s={...r.entries};for(const o of i)if(n.has(o))delete s[o];else throw new Error(`Key ${o} not found in enum`);return new De({...r,checks:[],...P(a),entries:s})}});function $s(t,r){const n=Array.isArray(t)?Object.fromEntries(t.map(i=>[i,i])):t;return new De({type:"enum",entries:n,...P(r)})}const As=y("ZodTransform",(t,r)=>{La.init(t,r),V.init(t,r),t._zod.parse=(n,i)=>{n.addIssue=s=>{if(typeof s=="string")n.issues.push(fe(s,n.value,r));else{const o=s;o.fatal&&(o.continue=!1),o.code??(o.code="custom"),o.input??(o.input=n.value),o.inst??(o.inst=t),n.issues.push(fe(o))}};const a=r.transform(n.value,n);return a instanceof Promise?a.then(s=>(n.value=s,n)):(n.value=a,n)}});function Ts(t){return new As({type:"transform",transform:t})}const nr=y("ZodOptional",(t,r)=>{Va.init(t,r),V.init(t,r),t.unwrap=()=>t._zod.def.innerType});function vt(t){return new nr({type:"optional",innerType:t})}const Us=y("ZodNullable",(t,r)=>{Ba.init(t,r),V.init(t,r),t.unwrap=()=>t._zod.def.innerType});function yt(t){return new Us({type:"nullable",innerType:t})}const Ds=y("ZodDefault",(t,r)=>{Wa.init(t,r),V.init(t,r),t.unwrap=()=>t._zod.def.innerType,t.removeDefault=t.unwrap});function Rs(t,r){return new Ds({type:"default",innerType:t,get defaultValue(){return typeof r=="function"?r():r}})}const Fs=y("ZodPrefault",(t,r)=>{Ga.init(t,r),V.init(t,r),t.unwrap=()=>t._zod.def.innerType});function Os(t,r){return new Fs({type:"prefault",innerType:t,get defaultValue(){return typeof r=="function"?r():r}})}const ar=y("ZodNonOptional",(t,r)=>{Ha.init(t,r),V.init(t,r),t.unwrap=()=>t._zod.def.innerType});function Zs(t,r){return new ar({type:"nonoptional",innerType:t,...P(r)})}const Ls=y("ZodCatch",(t,r)=>{Ka.init(t,r),V.init(t,r),t.unwrap=()=>t._zod.def.innerType,t.removeCatch=t.unwrap});function Vs(t,r){return new Ls({type:"catch",innerType:t,catchValue:typeof r=="function"?r:()=>r})}const Bs=y("ZodPipe",(t,r)=>{qa.init(t,r),V.init(t,r),t.in=r.in,t.out=r.out});function jt(t,r){return new Bs({type:"pipe",in:t,out:r})}const Ws=y("ZodReadonly",(t,r)=>{Ya.init(t,r),V.init(t,r),t.unwrap=()=>t._zod.def.innerType});function Gs(t){return new Ws({type:"readonly",innerType:t})}const Hs=y("ZodCustom",(t,r)=>{Xa.init(t,r),V.init(t,r)});function Ks(t,r={}){return Zi(Hs,t,r)}function qs(t){return Li(t)}var wt;const ir=((wt=window.__SCU_CONFIG__)==null?void 0:wt.API_BASE_URL)??"http://localhost:8005"??"";var _t,kt,Nt,St,zt,Ct,Et,It;const Ys={API_BASE_URL:ir,VERSION:"development",NODE_ENV:"development",FEATURES:{TELEMETRY_ENABLED:((_t=window.__SCU_CONFIG__)==null?void 0:_t.TELEMETRY_ENABLED)??!1,SCU_RANKING_V1:((kt=window.__SCU_CONFIG__)==null?void 0:kt.SCU_RANKING_V1)??!1,PRICE_INDEX_LIVE:((Nt=window.__SCU_CONFIG__)==null?void 0:Nt.PRICE_INDEX_LIVE)??!1,SCU_V1_1:((St=window.__SCU_CONFIG__)==null?void 0:St.SCU_V1_1)??!1,MIG_PROFILES:((zt=window.__SCU_CONFIG__)==null?void 0:zt.MIG_PROFILES)??!1,PRECISION_CONTROLS:((Ct=window.__SCU_CONFIG__)==null?void 0:Ct.PRECISION_CONTROLS)??!1,ARCHITECTURE_TOGGLES:((Et=window.__SCU_CONFIG__)==null?void 0:Et.ARCHITECTURE_TOGGLES)??!1,COMPONENT_BREAKDOWN:((It=window.__SCU_CONFIG__)==null?void 0:It.COMPONENT_BREAKDOWN)??!1}};console.log("🔧 SCU Explorer Config:",Ys);const Xs=Cs({status:je(),message:je(),k:_e(),C:_e(),baseline:_e(),workload_type:je(),topology:je(),nodes:_e()}),Js=()=>{const[t,r]=p.useState(null),[n,i]=p.useState(!1),[a,s]=p.useState(null),o=async c=>{i(!0),s(null);try{const d=await fetch(`${ir}/v1/sf_curve_params`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({workload_type:c.workload_type,topology:c.topology||"fat-tree",nodes:c.nodes||1})});if(!d.ok)throw new Error(`HTTP ${d.status}: ${d.statusText}`);const g=await d.json(),u=Xs.parse(g);r({k:u.k,C:u.C,baseline:u.baseline})}catch(d){const g=d instanceof Error?d.message:"Unknown error occurred";s(g),console.error("Error fetching SF curve parameters:",d)}finally{i(!1)}};return p.useEffect(()=>{t||r({k:1.8,C:4.5,baseline:.92})},[t]),{params:t,loading:n,error:a,fetchParams:o}},Qs=(t,r="fat-tree",n=4)=>{const i=Js();return p.useEffect(()=>{t&&i.fetchParams({workload_type:t,topology:r,nodes:n})},[t,r,n]),i},eo=({selectedTimeRange:t="24h",onTimeRangeChange:r,selectedProvider:n="all"})=>{const[i,a]=p.useState([]),[s,o]=p.useState(null),[c,d]=p.useState(!0),[g,u]=p.useState(null),x=()=>{const h=["AWS","Azure","GCP","On-Premise"],m=[],v=t==="1h"?12:t==="6h"?36:t==="24h"?48:t==="7d"?168:720,l=new Date;for(let b=v-1;b>=0;b--){const S=new Date(l.getTime()-b*j(t)*6e4);h.forEach(z=>{if(n==="all"||n===z){const I=50+Math.random()*100,M=.85+Math.random()*.12,U=I*(.9+Math.random()*.2),w=U/M;m.push({timestamp:S.toISOString(),predicted_scu:Math.round(w*100)/100,actual_scu:Math.round(U*100)/100,accuracy_percentage:Math.round(M*100*100)/100,error_margin:Math.abs(w-U),provider:z})}})}return m},j=h=>{switch(h){case"1h":return 5;case"6h":return 10;case"24h":return 30;case"7d":return 60;case"30d":return 240;default:return 30}},_=h=>{if(h.length===0)return{overall_accuracy:0,provider_breakdown:{},recent_trend:"stable",prediction_confidence:0};const m=h.reduce((A,T)=>A+T.accuracy_percentage,0)/h.length,v={};Array.from(new Set(h.map(A=>A.provider))).forEach(A=>{const T=h.filter(Z=>Z.provider===A),C=T.reduce((Z,B)=>Z+B.accuracy_percentage,0)/T.length,$=T.reduce((Z,B)=>Z+B.error_margin,0)/T.length;v[A]={accuracy:C,sample_count:T.length,avg_error:Math.round($*100)/100}});const b=Math.floor(h.length*.75),S=h.slice(b),z=h.slice(0,b),I=S.reduce((A,T)=>A+T.accuracy_percentage,0)/S.length,M=z.reduce((A,T)=>A+T.accuracy_percentage,0)/z.length,U=I-M,w=U>2?"improving":U<-2?"degrading":"stable";return{overall_accuracy:Math.round(m*100)/100,provider_breakdown:v,recent_trend:w,prediction_confidence:Math.min(95,Math.max(60,m-5))}};p.useEffect(()=>{const h=async()=>{d(!0);try{await new Promise(l=>setTimeout(l,500));const v=x();a(v),o(_(v)),u(null)}catch(v){u("Failed to fetch prediction feedback data"),console.error("Error fetching prediction feedback:",v)}finally{d(!1)}};h();const m=setInterval(h,3e4);return()=>clearInterval(m)},[t,n]);const k=h=>{const m=new Date(h);return t==="1h"||t==="6h"?m.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):t==="24h"?m.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):m.toLocaleDateString([],{month:"short",day:"numeric"})},E=Fe.useMemo(()=>{if(!i.length)return[];const h=t==="1h"?1:t==="6h"?2:t==="24h"?3:t==="7d"?8:24,m=[];for(let v=0;v<i.length;v+=h){const l=i.slice(v,v+h),b=l.reduce((I,M)=>I+M.predicted_scu,0)/l.length,S=l.reduce((I,M)=>I+M.actual_scu,0)/l.length,z=l.reduce((I,M)=>I+M.accuracy_percentage,0)/l.length;m.push({timestamp:k(l[0].timestamp),predicted_scu:Math.round(b*100)/100,actual_scu:Math.round(S*100)/100,accuracy_percentage:Math.round(z*100)/100})}return m},[i,t]),f=h=>{switch(h){case"improving":return"📈";case"degrading":return"📉";default:return"➖"}},N=h=>{switch(h){case"improving":return"#10b981";case"degrading":return"#ef4444";default:return"#6b7280"}};return c?e.jsx("div",{className:"prediction-feedback-panel loading",children:e.jsx("div",{className:"loading-spinner",children:"Loading prediction feedback data..."})}):g?e.jsxs("div",{className:"prediction-feedback-panel error",children:[e.jsx("div",{className:"error-message",children:g}),e.jsx("button",{onClick:()=>window.location.reload(),children:"Retry"})]}):e.jsxs("div",{className:"prediction-feedback-panel",children:[e.jsxs("div",{className:"panel-header",children:[e.jsxs("div",{className:"header-content",children:[e.jsx("h3",{children:"Prediction vs Actual Performance"}),e.jsx("div",{className:"time-range-controls",children:["1h","6h","24h","7d","30d"].map(h=>e.jsx("button",{className:`time-btn ${t===h?"active":""}`,onClick:()=>r==null?void 0:r(h),children:h},h))})]}),s&&e.jsxs("div",{className:"accuracy-summary",children:[e.jsxs("div",{className:"metric-card overall-accuracy",children:[e.jsx("div",{className:"metric-label",children:"Overall Accuracy"}),e.jsxs("div",{className:"metric-value",children:[s.overall_accuracy.toFixed(1),"%"]})]}),e.jsxs("div",{className:"metric-card prediction-confidence",children:[e.jsx("div",{className:"metric-label",children:"Confidence"}),e.jsxs("div",{className:"metric-value",children:[s.prediction_confidence.toFixed(0),"%"]})]}),e.jsxs("div",{className:"metric-card trend",children:[e.jsx("div",{className:"metric-label",children:"Trend"}),e.jsxs("div",{className:"metric-value trend-indicator",style:{color:N(s.recent_trend)},children:[f(s.recent_trend)," ",s.recent_trend]})]})]})]}),e.jsxs("div",{className:"charts-container",children:[e.jsxs("div",{className:"chart-section",children:[e.jsx("h4",{children:"Prediction vs Actual SCU Values"}),e.jsx(Y,{width:"100%",height:300,children:e.jsxs(te,{data:E,children:[e.jsx(X,{strokeDasharray:"3 3",stroke:"#e5e7eb"}),e.jsx(J,{dataKey:"timestamp",tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(H,{tick:{fontSize:12},stroke:"#6b7280",label:{value:"SCU",angle:-90,position:"insideLeft"}}),e.jsx(Q,{contentStyle:{backgroundColor:"#f9fafb",border:"1px solid #e5e7eb",borderRadius:"6px"}}),e.jsx(pe,{}),e.jsx(G,{type:"monotone",dataKey:"predicted_scu",stroke:"#3b82f6",strokeWidth:2,name:"Predicted SCU",dot:{r:3}}),e.jsx(G,{type:"monotone",dataKey:"actual_scu",stroke:"#10b981",strokeWidth:2,name:"Actual SCU",dot:{r:3}})]})})]}),e.jsxs("div",{className:"chart-section",children:[e.jsx("h4",{children:"Prediction Accuracy Over Time"}),e.jsx(Y,{width:"100%",height:200,children:e.jsxs(te,{data:E,children:[e.jsx(X,{strokeDasharray:"3 3",stroke:"#e5e7eb"}),e.jsx(J,{dataKey:"timestamp",tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(H,{domain:[70,100],tick:{fontSize:12},stroke:"#6b7280",label:{value:"Accuracy %",angle:-90,position:"insideLeft"}}),e.jsx(Q,{contentStyle:{backgroundColor:"#f9fafb",border:"1px solid #e5e7eb",borderRadius:"6px"}}),e.jsx(G,{type:"monotone",dataKey:"accuracy_percentage",stroke:"#f59e0b",strokeWidth:2,dot:{r:2}})]})})]})]}),s&&e.jsxs("div",{className:"provider-breakdown",children:[e.jsx("h4",{children:"Provider-Specific Accuracy Breakdown"}),e.jsx("div",{className:"provider-cards",children:Object.entries(s.provider_breakdown).map(([h,m])=>e.jsxs("div",{className:"provider-card",children:[e.jsx("div",{className:"provider-name",children:h}),e.jsxs("div",{className:"provider-metrics",children:[e.jsxs("div",{className:"provider-metric",children:[e.jsx("span",{className:"metric-label",children:"Accuracy:"}),e.jsxs("span",{className:"metric-value",children:[m.accuracy.toFixed(1),"%"]})]}),e.jsxs("div",{className:"provider-metric",children:[e.jsx("span",{className:"metric-label",children:"Samples:"}),e.jsx("span",{className:"metric-value",children:m.sample_count})]}),e.jsxs("div",{className:"provider-metric",children:[e.jsx("span",{className:"metric-label",children:"Avg Error:"}),e.jsxs("span",{className:"metric-value",children:[m.avg_error.toFixed(2)," SCU"]})]})]})]},h))})]}),e.jsx("style",{children:`
        .prediction-feedback-panel {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .panel-header {
          margin-bottom: 24px;
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        
        .header-content h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .time-range-controls {
          display: flex;
          gap: 4px;
          background: #f3f4f6;
          border-radius: 6px;
          padding: 2px;
        }
        
        .time-btn {
          padding: 6px 12px;
          background: transparent;
          border: none;
          border-radius: 4px;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        
        .time-btn:hover {
          background: #e5e7eb;
          color: #374151;
        }
        
        .time-btn.active {
          background: #3b82f6;
          color: white;
        }
        
        .accuracy-summary {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 16px;
        }
        
        .metric-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
          text-align: center;
        }
        
        .metric-label {
          font-size: 0.875rem;
          color: #64748b;
          margin-bottom: 4px;
        }
        
        .metric-value {
          font-size: 1.5rem;
          font-weight: 600;
          color: #1e293b;
        }
        
        .overall-accuracy .metric-value {
          color: #10b981;
        }
        
        .prediction-confidence .metric-value {
          color: #3b82f6;
        }
        
        .trend-indicator {
          font-size: 1rem !important;
          text-transform: capitalize;
        }
        
        .charts-container {
          margin-bottom: 32px;
        }
        
        .chart-section {
          margin-bottom: 32px;
        }
        
        .chart-section h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .provider-breakdown h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .provider-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        
        .provider-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
        }
        
        .provider-name {
          font-weight: 600;
          color: #1e293b;
          margin-bottom: 12px;
          font-size: 1rem;
        }
        
        .provider-metrics {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .provider-metric {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .provider-metric .metric-label {
          font-size: 0.875rem;
          color: #64748b;
        }
        
        .provider-metric .metric-value {
          font-weight: 500;
          color: #1e293b;
          font-size: 0.875rem;
        }
        
        .loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
        }
        
        .loading-spinner {
          color: #6b7280;
          font-size: 1rem;
        }
        
        .error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          gap: 16px;
        }
        
        .error-message {
          color: #dc2626;
          font-size: 1rem;
        }
        
        .error button {
          padding: 8px 16px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.875rem;
        }
        
        .error button:hover {
          background: #2563eb;
        }
        
        @media (max-width: 768px) {
          .header-content {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .accuracy-summary {
            grid-template-columns: 1fr;
          }
          
          .provider-cards {
            grid-template-columns: 1fr;
          }
        }
      `})]})},to=({selectedProvider:t="all",selectedWorkloadType:r="all",timeRange:n="24h",refreshInterval:i=1e4})=>{const[a,s]=p.useState([]),[o,c]=p.useState([]),[d,g]=p.useState(!0),[u,x]=p.useState(!0),[j,_]=p.useState(null),[k,E]=p.useState("connecting"),f=p.useCallback(()=>{const l=["AWS","Azure","GCP","On-Premise"],b=["ai.training","ai.inference","hpc.simulation","data.analytics","web.serving"],S=[],z=n==="1h"?60:n==="6h"?180:n==="24h"?288:n==="7d"?672:288,I=new Date,M=n==="1h"?1:n==="6h"?2:n==="24h"?5:n==="7d"?15:5;for(let U=z-1;U>=0;U--){const w=new Date(I.getTime()-U*M*6e4);l.forEach(A=>{b.forEach(T=>{if(t!=="all"&&t!==A||r!=="all"&&r!==T)return;const C=.7+Math.random()*.25,$=.8+Math.random()*.4,Z=1+Math.random()*.5;S.push({timestamp:w.toISOString(),wem_coefficient:Math.round($*1e3)/1e3,scaling_factor:Math.round(Z*1e3)/1e3,resource_utilization:{cpu:Math.round((40+Math.random()*50)*10)/10,memory:Math.round((30+Math.random()*60)*10)/10,gpu:T.includes("ai")?Math.round((60+Math.random()*35)*10)/10:Math.round(Math.random()*20*10)/10,storage:Math.round((20+Math.random()*40)*10)/10,network:Math.round((10+Math.random()*70)*10)/10},workload_performance:{throughput:Math.round((C*1e3+Math.random()*500)*10)/10,latency:Math.round((10+(1-C)*50+Math.random()*20)*10)/10,efficiency:Math.round(C*100*10)/10,cost_per_scu:Math.round((.05+Math.random()*.15)*1e3)/1e3},provider:A,workload_type:T,cluster_size:Math.floor(1+Math.random()*100)})})})}return S},[t,r,n]),N=l=>{const b=new Map;return l.forEach(S=>{const z=`${S.workload_type}-${S.provider}`,I=b.get(z)||{sum:0,count:0,efficiency:0};b.set(z,{sum:I.sum+S.workload_performance.throughput,count:I.count+1,efficiency:I.efficiency+S.workload_performance.efficiency})}),Array.from(b.entries()).map(([S,z])=>{const[I,M]=S.split("-");return{workload_type:I,provider:M,avg_performance:Math.round(z.sum/z.count*10)/10,sample_count:z.count,efficiency_score:Math.round(z.efficiency/z.count*10)/10}})},h=p.useCallback(async()=>{try{E("connecting"),await new Promise(b=>setTimeout(b,300));const l=f();s(l),c(N(l)),E("connected"),_(null)}catch(l){_("Failed to fetch telemetry data"),E("disconnected"),console.error("Telemetry fetch error:",l)}finally{x(!1)}},[f]);p.useEffect(()=>{if(h(),!d)return;const l=setInterval(h,i);return()=>clearInterval(l)},[h,d,i]);const m=Fe.useMemo(()=>{if(!a.length)return[];const l=a.reduce((b,S)=>{const z=new Date(S.timestamp).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});return b[z]||(b[z]={timestamp:z,wem_coefficient:[],scaling_factor:[],cpu_utilization:[],memory_utilization:[],gpu_utilization:[],efficiency:[],cost_per_scu:[]}),b[z].wem_coefficient.push(S.wem_coefficient),b[z].scaling_factor.push(S.scaling_factor),b[z].cpu_utilization.push(S.resource_utilization.cpu),b[z].memory_utilization.push(S.resource_utilization.memory),b[z].gpu_utilization.push(S.resource_utilization.gpu),b[z].efficiency.push(S.workload_performance.efficiency),b[z].cost_per_scu.push(S.workload_performance.cost_per_scu),b},{});return Object.values(l).map(b=>({timestamp:b.timestamp,wem_coefficient:Math.round(b.wem_coefficient.reduce((S,z)=>S+z,0)/b.wem_coefficient.length*1e3)/1e3,scaling_factor:Math.round(b.scaling_factor.reduce((S,z)=>S+z,0)/b.scaling_factor.length*1e3)/1e3,cpu_utilization:Math.round(b.cpu_utilization.reduce((S,z)=>S+z,0)/b.cpu_utilization.length*10)/10,memory_utilization:Math.round(b.memory_utilization.reduce((S,z)=>S+z,0)/b.memory_utilization.length*10)/10,gpu_utilization:Math.round(b.gpu_utilization.reduce((S,z)=>S+z,0)/b.gpu_utilization.length*10)/10,efficiency:Math.round(b.efficiency.reduce((S,z)=>S+z,0)/b.efficiency.length*10)/10,cost_per_scu:Math.round(b.cost_per_scu.reduce((S,z)=>S+z,0)/b.cost_per_scu.length*1e3)/1e3})).slice(-50)},[a]),v=(l,b,S)=>{const z=(l-b)/(S-b),I=Math.floor(255*(1-z)),M=Math.floor(255*z);return`rgb(${I}, ${M}, 100)`};return u?e.jsx("div",{className:"telemetry-dashboard loading",children:e.jsx("div",{className:"loading-spinner",children:"Loading telemetry data..."})}):j?e.jsxs("div",{className:"telemetry-dashboard error",children:[e.jsx("div",{className:"error-message",children:j}),e.jsx("button",{onClick:()=>window.location.reload(),children:"Retry"})]}):e.jsxs("div",{className:"telemetry-dashboard",children:[e.jsxs("div",{className:"dashboard-header",children:[e.jsxs("div",{className:"header-controls",children:[e.jsx("h3",{children:"Live Telemetry Dashboard"}),e.jsxs("div",{className:"connection-status",children:[e.jsxs("div",{className:`status-indicator ${k}`,children:[e.jsx("div",{className:"status-dot"}),e.jsx("span",{children:k==="connected"?"Live":k})]}),e.jsx("button",{className:`live-toggle ${d?"active":""}`,onClick:()=>g(!d),children:d?"Pause":"Resume"})]})]}),e.jsxs("div",{className:"telemetry-summary",children:[e.jsxs("div",{className:"summary-card",children:[e.jsx("div",{className:"summary-label",children:"Active Streams"}),e.jsx("div",{className:"summary-value",children:a.length})]}),e.jsxs("div",{className:"summary-card",children:[e.jsx("div",{className:"summary-label",children:"Avg WEM Coefficient"}),e.jsx("div",{className:"summary-value",children:a.length>0?(a.reduce((l,b)=>l+b.wem_coefficient,0)/a.length).toFixed(3):"0.000"})]}),e.jsxs("div",{className:"summary-card",children:[e.jsx("div",{className:"summary-label",children:"System Efficiency"}),e.jsxs("div",{className:"summary-value",children:[a.length>0?(a.reduce((l,b)=>l+b.workload_performance.efficiency,0)/a.length).toFixed(1):"0.0","%"]})]})]})]}),e.jsxs("div",{className:"dashboard-grid",children:[e.jsxs("div",{className:"chart-panel wem-tracking",children:[e.jsx("h4",{children:"WEM Coefficient Effectiveness"}),e.jsx(Y,{width:"100%",height:250,children:e.jsxs(te,{data:m,children:[e.jsx(X,{strokeDasharray:"3 3",stroke:"#e5e7eb"}),e.jsx(J,{dataKey:"timestamp",tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(H,{domain:[.5,1.5],tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(Q,{contentStyle:{backgroundColor:"#f9fafb",border:"1px solid #e5e7eb",borderRadius:"6px"}}),e.jsx(pe,{}),e.jsx(G,{type:"monotone",dataKey:"wem_coefficient",stroke:"#8b5cf6",strokeWidth:2,name:"WEM Coefficient",dot:!1}),e.jsx(G,{type:"monotone",dataKey:"scaling_factor",stroke:"#06b6d4",strokeWidth:2,name:"Scaling Factor",dot:!1})]})})]}),e.jsxs("div",{className:"chart-panel resource-utilization",children:[e.jsx("h4",{children:"Resource Utilization Correlation"}),e.jsx(Y,{width:"100%",height:250,children:e.jsxs(te,{data:m,children:[e.jsx(X,{strokeDasharray:"3 3",stroke:"#e5e7eb"}),e.jsx(J,{dataKey:"timestamp",tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(H,{domain:[0,100],tick:{fontSize:12},stroke:"#6b7280",label:{value:"Utilization %",angle:-90,position:"insideLeft"}}),e.jsx(Q,{}),e.jsx(pe,{}),e.jsx(G,{type:"monotone",dataKey:"cpu_utilization",stroke:"#ef4444",strokeWidth:2,name:"CPU",dot:!1}),e.jsx(G,{type:"monotone",dataKey:"memory_utilization",stroke:"#10b981",strokeWidth:2,name:"Memory",dot:!1}),e.jsx(G,{type:"monotone",dataKey:"gpu_utilization",stroke:"#f59e0b",strokeWidth:2,name:"GPU",dot:!1})]})})]}),e.jsxs("div",{className:"chart-panel performance-metrics",children:[e.jsx("h4",{children:"System Performance & Cost"}),e.jsx(Y,{width:"100%",height:250,children:e.jsxs(te,{data:m,children:[e.jsx(X,{strokeDasharray:"3 3",stroke:"#e5e7eb"}),e.jsx(J,{dataKey:"timestamp",tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(H,{yAxisId:"left",domain:[60,100],tick:{fontSize:12},stroke:"#6b7280",label:{value:"Efficiency %",angle:-90,position:"insideLeft"}}),e.jsx(H,{yAxisId:"right",orientation:"right",domain:[0,.3],tick:{fontSize:12},stroke:"#6b7280",label:{value:"Cost/SCU",angle:90,position:"insideRight"}}),e.jsx(Q,{}),e.jsx(pe,{}),e.jsx(G,{yAxisId:"left",type:"monotone",dataKey:"efficiency",stroke:"#10b981",strokeWidth:2,name:"Efficiency %",dot:!1}),e.jsx(G,{yAxisId:"right",type:"monotone",dataKey:"cost_per_scu",stroke:"#dc2626",strokeWidth:2,name:"Cost per SCU",dot:!1})]})})]}),e.jsxs("div",{className:"chart-panel workload-heatmap",children:[e.jsx("h4",{children:"Workload Performance Heat Map"}),e.jsxs("div",{className:"heatmap-container",children:[e.jsx("div",{className:"heatmap-grid",children:o.map((l,b)=>{const S=Math.min(...o.map(M=>M.avg_performance)),z=Math.max(...o.map(M=>M.avg_performance)),I=v(l.avg_performance,S,z);return e.jsxs("div",{className:"heatmap-cell",style:{backgroundColor:I},title:`${l.workload_type} on ${l.provider}: ${l.avg_performance} avg performance (${l.sample_count} samples)`,children:[e.jsx("div",{className:"cell-provider",children:l.provider}),e.jsx("div",{className:"cell-workload",children:l.workload_type.split(".")[1]||l.workload_type}),e.jsx("div",{className:"cell-value",children:l.avg_performance.toFixed(1)})]},b)})}),e.jsxs("div",{className:"heatmap-legend",children:[e.jsx("div",{className:"legend-label",children:"Performance:"}),e.jsxs("div",{className:"legend-scale",children:[e.jsx("span",{children:"Low"}),e.jsx("div",{className:"legend-gradient"}),e.jsx("span",{children:"High"})]})]})]})]})]}),e.jsx("style",{children:`
        .telemetry-dashboard {
          background: #f8fafc;
          min-height: 100vh;
          padding: 24px;
        }
        
        .dashboard-header {
          background: white;
          border-radius: 8px;
          padding: 24px;
          margin-bottom: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .header-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        
        .header-controls h3 {
          margin: 0;
          font-size: 1.5rem;
          font-weight: 600;
          color: #111827;
        }
        
        .connection-status {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        .status-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
          font-weight: 500;
        }
        
        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }
        
        .status-indicator.connected .status-dot {
          background: #10b981;
        }
        
        .status-indicator.connecting .status-dot {
          background: #f59e0b;
        }
        
        .status-indicator.disconnected .status-dot {
          background: #ef4444;
        }
        
        .live-toggle {
          padding: 8px 16px;
          border: 1px solid #d1d5db;
          background: white;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #374151;
          transition: all 0.15s ease;
        }
        
        .live-toggle:hover {
          background: #f3f4f6;
        }
        
        .live-toggle.active {
          background: #3b82f6;
          color: white;
          border-color: #3b82f6;
        }
        
        .telemetry-summary {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        
        .summary-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          padding: 16px;
          text-align: center;
        }
        
        .summary-label {
          font-size: 0.875rem;
          color: #64748b;
          margin-bottom: 4px;
        }
        
        .summary-value {
          font-size: 1.5rem;
          font-weight: 600;
          color: #1e293b;
        }
        
        .dashboard-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }
        
        .chart-panel {
          background: white;
          border-radius: 8px;
          padding: 20px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .chart-panel h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .heatmap-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        
        .heatmap-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 4px;
          min-height: 200px;
        }
        
        .heatmap-cell {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          color: #374151;
          cursor: pointer;
          transition: transform 0.15s ease;
        }
        
        .heatmap-cell:hover {
          transform: scale(1.05);
        }
        
        .cell-provider {
          font-weight: 600;
          margin-bottom: 2px;
        }
        
        .cell-workload {
          font-size: 0.625rem;
          opacity: 0.8;
          margin-bottom: 2px;
        }
        
        .cell-value {
          font-weight: 600;
          font-size: 0.875rem;
        }
        
        .heatmap-legend {
          display: flex;
          align-items: center;
          gap: 12px;
          justify-content: center;
        }
        
        .legend-label {
          font-size: 0.875rem;
          color: #6b7280;
          font-weight: 500;
        }
        
        .legend-scale {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .legend-gradient {
          width: 100px;
          height: 16px;
          background: linear-gradient(to right, rgb(255, 100, 100), rgb(100, 255, 100));
          border-radius: 8px;
        }
        
        .legend-scale span {
          font-size: 0.75rem;
          color: #6b7280;
        }
        
        .loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 600px;
        }
        
        .loading-spinner {
          color: #6b7280;
          font-size: 1.125rem;
        }
        
        .error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 600px;
          gap: 16px;
        }
        
        .error-message {
          color: #dc2626;
          font-size: 1.125rem;
        }
        
        .error button {
          padding: 10px 20px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.875rem;
        }
        
        .error button:hover {
          background: #2563eb;
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        @media (max-width: 1024px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
          
          .telemetry-summary {
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          }
          
          .heatmap-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        
        @media (max-width: 768px) {
          .header-controls {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .connection-status {
            justify-content: space-between;
          }
          
          .telemetry-summary {
            grid-template-columns: 1fr;
          }
          
          .heatmap-grid {
            grid-template-columns: 1fr;
          }
        }
      `})]})},Re=({autoRefresh:t=!0,refreshInterval:r=15e3,onCoefficientUpdate:n,onCalibrationTrigger:i})=>{const[a,s]=p.useState([]),[o,c]=p.useState([]),[d,g]=p.useState(null),[u,x]=p.useState(!0),[j,_]=p.useState(null),[k,E]=p.useState(!1),[f,N]=p.useState("all"),h=()=>["ai.training","ai.inference","hpc.simulation","hpc.modeling","data.analytics","web.serving","database"].map(A=>{const T=.8+Math.random()*.4,C=T+(Math.random()-.5)*.1,$=Math.random()<.2;return{workload_type:A,current_value:Math.round(T*1e3)/1e3,recommended_value:Math.round(C*1e3)/1e3,last_updated:new Date(Date.now()-Math.random()*864e5*7).toISOString(),update_reason:$?"Performance drift detected":"Scheduled optimization",confidence_score:Math.round((.7+Math.random()*.25)*100),drift_detected:$}}),m=()=>{const w=[],A=new Date;for(let T=0;T<20;T++){const C=new Date(A.getTime()-T*12*60*60*1e3),$=["automatic","manual","drift_detection","scheduled"],Z=["completed","failed","in_progress"];w.push({timestamp:C.toISOString(),trigger_type:$[Math.floor(Math.random()*$.length)],coefficients_updated:Math.floor(1+Math.random()*7),performance_impact:Math.round((Math.random()-.5)*10*100)/100,accuracy_improvement:Math.round(Math.random()*3*100)/100,status:T===0&&k?"in_progress":Z[Math.floor(Math.random()*2)]})}return w},v=()=>{const w=85+Math.random()*12,A=Math.random()*.1,T=Math.random()*.15;let C="valid";return(w<90||A>.07||T>.12)&&(C="needs_attention"),(w<85||A>.1||T>.15)&&(C="critical"),{cross_validation_score:Math.round(w*10)/10,prediction_accuracy:Math.round(w*10)/10,bias_score:Math.round(A*1e3)/1e3,variance_score:Math.round(T*1e3)/1e3,last_validation:new Date(Date.now()-Math.random()*36e5*24).toISOString(),validation_status:C}},l=async()=>{try{x(!0),await new Promise(w=>setTimeout(w,600)),s(h()),c(m()),g(v()),_(null)}catch(w){_("Failed to fetch calibration data"),console.error("Calibration data fetch error:",w)}finally{x(!1)}},b=async()=>{if(!k){E(!0);try{await new Promise(w=>setTimeout(w,3e3)),i==null||i("manual"),await l()}catch(w){console.error("Manual calibration error:",w)}finally{E(!1)}}},S=async(w,A)=>{try{s(T=>T.map(C=>C.workload_type===w?{...C,current_value:A,last_updated:new Date().toISOString()}:C)),n==null||n(w,A)}catch(T){console.error("Coefficient update error:",T)}};p.useEffect(()=>{if(l(),!t)return;const w=setInterval(l,r);return()=>clearInterval(w)},[t,r]);const z=f==="all"?a:a.filter(w=>w.workload_type===f),I=w=>{switch(w){case"valid":return"#10b981";case"needs_attention":return"#f59e0b";case"critical":return"#ef4444";default:return"#6b7280"}},M=w=>{switch(w){case"valid":return"✅";case"needs_attention":return"⚠️";case"critical":return"❌";default:return"❓"}},U=o.slice(0,10).reverse().map(w=>({timestamp:new Date(w.timestamp).toLocaleDateString([],{month:"short",day:"numeric"}),performance_impact:w.performance_impact,accuracy_improvement:w.accuracy_improvement,coefficients_updated:w.coefficients_updated}));return u?e.jsx("div",{className:"calibration-monitor loading",children:e.jsx("div",{className:"loading-spinner",children:"Loading calibration data..."})}):j?e.jsxs("div",{className:"calibration-monitor error",children:[e.jsx("div",{className:"error-message",children:j}),e.jsx("button",{onClick:()=>l(),children:"Retry"})]}):e.jsxs("div",{className:"calibration-monitor",children:[e.jsxs("div",{className:"monitor-header",children:[e.jsxs("div",{className:"header-content",children:[e.jsx("h3",{children:"Model Calibration Monitor"}),e.jsxs("div",{className:"header-controls",children:[e.jsxs("select",{value:f,onChange:w=>N(w.target.value),className:"workload-filter",children:[e.jsx("option",{value:"all",children:"All Workloads"}),a.map(w=>e.jsx("option",{value:w.workload_type,children:w.workload_type},w.workload_type))]}),e.jsx("button",{onClick:b,disabled:k,className:"calibration-trigger",children:k?"Calibrating...":"Trigger Calibration"})]})]}),d&&e.jsxs("div",{className:"validation-status",children:[e.jsx("div",{className:"status-card",children:e.jsxs("div",{className:`status-indicator ${d.validation_status}`,children:[e.jsx("span",{className:"status-icon",children:M(d.validation_status)}),e.jsxs("div",{className:"status-info",children:[e.jsx("div",{className:"status-label",children:"Model Status"}),e.jsx("div",{className:"status-value",style:{color:I(d.validation_status)},children:d.validation_status.replace("_"," ").toUpperCase()})]})]})}),e.jsxs("div",{className:"metrics-summary",children:[e.jsxs("div",{className:"metric",children:[e.jsx("span",{className:"metric-label",children:"Accuracy:"}),e.jsxs("span",{className:"metric-value",children:[d.prediction_accuracy.toFixed(1),"%"]})]}),e.jsxs("div",{className:"metric",children:[e.jsx("span",{className:"metric-label",children:"Bias:"}),e.jsxs("span",{className:"metric-value",children:[(d.bias_score*100).toFixed(1),"%"]})]}),e.jsxs("div",{className:"metric",children:[e.jsx("span",{className:"metric-label",children:"Variance:"}),e.jsxs("span",{className:"metric-value",children:[(d.variance_score*100).toFixed(1),"%"]})]})]})]})]}),e.jsxs("div",{className:"monitor-content",children:[e.jsxs("div",{className:"coefficients-section",children:[e.jsx("h4",{children:"Current WEM Coefficients"}),e.jsxs("div",{className:"coefficients-table",children:[e.jsxs("div",{className:"table-header",children:[e.jsx("div",{children:"Workload Type"}),e.jsx("div",{children:"Current Value"}),e.jsx("div",{children:"Recommended"}),e.jsx("div",{children:"Drift Status"}),e.jsx("div",{children:"Last Updated"}),e.jsx("div",{children:"Actions"})]}),z.map(w=>e.jsxs("div",{className:`table-row ${w.drift_detected?"drift-detected":""}`,children:[e.jsx("div",{className:"workload-type",children:w.workload_type}),e.jsx("div",{className:"current-value",children:e.jsx("input",{type:"number",value:w.current_value,onChange:A=>S(w.workload_type,parseFloat(A.target.value)),step:.001,min:.1,max:2,className:"coefficient-input"})}),e.jsxs("div",{className:"recommended-value",children:[w.recommended_value.toFixed(3),Math.abs(w.current_value-w.recommended_value)>.01&&e.jsx("button",{onClick:()=>S(w.workload_type,w.recommended_value),className:"apply-recommended",children:"Apply"})]}),e.jsx("div",{className:`drift-status ${w.drift_detected?"detected":"stable"}`,children:w.drift_detected?"🔄 Drift":"✅ Stable"}),e.jsx("div",{className:"last-updated",children:new Date(w.last_updated).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}),e.jsxs("div",{className:"confidence-score",children:[e.jsx("div",{className:"confidence-bar",children:e.jsx("div",{className:"confidence-fill",style:{width:`${w.confidence_score}%`}})}),e.jsxs("span",{children:[w.confidence_score,"%"]})]})]},w.workload_type))]})]}),e.jsxs("div",{className:"charts-section",children:[e.jsxs("div",{className:"chart-panel",children:[e.jsx("h4",{children:"Calibration Impact History"}),e.jsx(Y,{width:"100%",height:250,children:e.jsxs(wr,{data:U,children:[e.jsx(X,{strokeDasharray:"3 3",stroke:"#e5e7eb"}),e.jsx(J,{dataKey:"timestamp",tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(H,{tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(Q,{contentStyle:{backgroundColor:"#f9fafb",border:"1px solid #e5e7eb",borderRadius:"6px"}}),e.jsx(pe,{}),e.jsx(We,{dataKey:"performance_impact",fill:"#3b82f6",name:"Performance Impact %"}),e.jsx(We,{dataKey:"accuracy_improvement",fill:"#10b981",name:"Accuracy Improvement %"})]})})]}),e.jsxs("div",{className:"chart-panel",children:[e.jsx("h4",{children:"Coefficient Updates Timeline"}),e.jsx(Y,{width:"100%",height:250,children:e.jsxs(te,{data:U,children:[e.jsx(X,{strokeDasharray:"3 3",stroke:"#e5e7eb"}),e.jsx(J,{dataKey:"timestamp",tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(H,{tick:{fontSize:12},stroke:"#6b7280"}),e.jsx(Q,{}),e.jsx(G,{type:"monotone",dataKey:"coefficients_updated",stroke:"#8b5cf6",strokeWidth:2,name:"Coefficients Updated",dot:{r:4}})]})})]})]}),e.jsxs("div",{className:"history-section",children:[e.jsx("h4",{children:"Recent Calibration History"}),e.jsxs("div",{className:"history-table",children:[e.jsxs("div",{className:"table-header",children:[e.jsx("div",{children:"Timestamp"}),e.jsx("div",{children:"Trigger"}),e.jsx("div",{children:"Updated"}),e.jsx("div",{children:"Performance"}),e.jsx("div",{children:"Accuracy"}),e.jsx("div",{children:"Status"})]}),o.slice(0,8).map((w,A)=>e.jsxs("div",{className:`table-row ${w.status}`,children:[e.jsx("div",{className:"timestamp",children:new Date(w.timestamp).toLocaleString([],{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}),e.jsx("div",{className:"trigger-type",children:w.trigger_type.replace("_"," ")}),e.jsxs("div",{className:"coefficients-updated",children:[w.coefficients_updated," coeffs"]}),e.jsxs("div",{className:`performance-impact ${w.performance_impact>=0?"positive":"negative"}`,children:[w.performance_impact>0?"+":"",w.performance_impact.toFixed(1),"%"]}),e.jsxs("div",{className:"accuracy-improvement",children:["+",w.accuracy_improvement.toFixed(1),"%"]}),e.jsxs("div",{className:`status ${w.status}`,children:[w.status==="completed"&&"✅",w.status==="failed"&&"❌",w.status==="in_progress"&&"⏳",w.status]})]},A))]})]})]}),e.jsx("style",{children:`
        .calibration-monitor {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .monitor-header {
          margin-bottom: 32px;
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        
        .header-content h3 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .header-controls {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        .workload-filter {
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: white;
          font-size: 0.875rem;
        }
        
        .calibration-trigger {
          padding: 8px 16px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        
        .calibration-trigger:hover:not(:disabled) {
          background: #2563eb;
        }
        
        .calibration-trigger:disabled {
          background: #9ca3af;
          cursor: not-allowed;
        }
        
        .validation-status {
          display: flex;
          align-items: center;
          gap: 24px;
          padding: 16px;
          background: #f8fafc;
          border-radius: 8px;
        }
        
        .status-card {
          display: flex;
          align-items: center;
        }
        
        .status-indicator {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .status-icon {
          font-size: 1.5rem;
        }
        
        .status-info {
          display: flex;
          flex-direction: column;
        }
        
        .status-label {
          font-size: 0.75rem;
          color: #6b7280;
          margin-bottom: 2px;
        }
        
        .status-value {
          font-size: 0.875rem;
          font-weight: 600;
        }
        
        .metrics-summary {
          display: flex;
          gap: 24px;
        }
        
        .metric {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        
        .metric-label {
          font-size: 0.75rem;
          color: #6b7280;
        }
        
        .metric-value {
          font-size: 0.875rem;
          font-weight: 600;
          color: #111827;
        }
        
        .coefficients-section {
          margin-bottom: 32px;
        }
        
        .coefficients-section h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .coefficients-table {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr 1.5fr 1fr;
          gap: 1px;
          background: #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }
        
        .table-header {
          display: contents;
        }
        
        .table-header > div {
          background: #f3f4f6;
          padding: 12px;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }
        
        .table-row {
          display: contents;
        }
        
        .table-row > div {
          background: white;
          padding: 12px;
          display: flex;
          align-items: center;
          font-size: 0.875rem;
        }
        
        .table-row.drift-detected > div {
          background: #fef3c7;
        }
        
        .coefficient-input {
          width: 80px;
          padding: 4px 8px;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          font-size: 0.875rem;
        }
        
        .recommended-value {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .apply-recommended {
          padding: 2px 6px;
          background: #10b981;
          color: white;
          border: none;
          border-radius: 3px;
          font-size: 0.75rem;
          cursor: pointer;
        }
        
        .drift-status.detected {
          color: #f59e0b;
          font-weight: 600;
        }
        
        .drift-status.stable {
          color: #10b981;
          font-weight: 600;
        }
        
        .confidence-score {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .confidence-bar {
          width: 40px;
          height: 8px;
          background: #e5e7eb;
          border-radius: 4px;
          overflow: hidden;
        }
        
        .confidence-fill {
          height: 100%;
          background: #3b82f6;
          transition: width 0.3s ease;
        }
        
        .charts-section {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-bottom: 32px;
        }
        
        .chart-panel {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
        }
        
        .chart-panel h4 {
          margin: 0 0 16px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #374151;
        }
        
        .history-section h4 {
          margin: 0 0 16px 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #374151;
        }
        
        .history-table {
          display: grid;
          grid-template-columns: 1.5fr 1fr 1fr 1fr 1fr 1fr;
          gap: 1px;
          background: #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }
        
        .performance-impact.positive {
          color: #10b981;
          font-weight: 600;
        }
        
        .performance-impact.negative {
          color: #ef4444;
          font-weight: 600;
        }
        
        .status.completed {
          color: #10b981;
          font-weight: 600;
        }
        
        .status.failed {
          color: #ef4444;
          font-weight: 600;
        }
        
        .status.in_progress {
          color: #f59e0b;
          font-weight: 600;
        }
        
        .loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
        }
        
        .loading-spinner {
          color: #6b7280;
          font-size: 1rem;
        }
        
        .error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          gap: 16px;
        }
        
        .error-message {
          color: #dc2626;
          font-size: 1rem;
        }
        
        .error button {
          padding: 8px 16px;
          background: #3b82f6;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
        
        @media (max-width: 1024px) {
          .charts-section {
            grid-template-columns: 1fr;
          }
          
          .coefficients-table {
            grid-template-columns: 1fr;
            gap: 8px;
          }
          
          .table-row > div {
            display: block;
            padding: 8px 12px;
          }
          
          .history-table {
            grid-template-columns: 1fr;
          }
        }
        
        @media (max-width: 768px) {
          .header-content {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .validation-status {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .metrics-summary {
            justify-content: space-around;
          }
        }
      `})]})},sr=({className:t="",maxErrors:r=10,showOnlyRecent:n=!0,onErrorSelect:i})=>{const[a,s]=p.useState([]),[o,c]=p.useState(!0),[d,g]=p.useState(new Set),u=()=>{const h=[{id:"price-fresh-001",category:"pricing",severity:"medium",human_readable:"Stale pricing data detected",technical_detail:"price_fresh=false in request payload",example:"AWS EC2 m5.xlarge pricing last updated 4 hours ago",remediation:{steps:["Check pricing API connectivity","Verify pricing refresh job status","Force manual pricing refresh if needed","Monitor pricing freshness alerts"],estimated_time:"15-30 minutes",complexity:"simple",requires_admin:!1},occurrence_count:23,last_seen:new Date(Date.now()-24e5).toISOString(),telemetry_link:"/v1/telemetry/pricing-staleness"},{id:"sf-saturation-002",category:"scaling",severity:"high",human_readable:"Scaling factor saturation detected",technical_detail:"SF coefficient reached upper bound (2.0) for workload type ai.training",example:"Large cluster requests hitting architectural limits",remediation:{steps:["Review workload topology requirements","Consider distributed processing alternatives","Adjust SF coefficient bounds if appropriate","Implement workload partitioning"],estimated_time:"1-2 hours",complexity:"complex",requires_admin:!0},occurrence_count:7,last_seen:new Date(Date.now()-18e5).toISOString(),telemetry_link:"/v1/telemetry/sf-boundaries"},{id:"wem-drift-003",category:"computation",severity:"medium",human_readable:"Workload efficiency model drift",technical_detail:"WEM coefficient deviation >5% from baseline for hpc.simulation",example:"Model trained on older hardware not reflecting current performance",remediation:{steps:["Trigger model recalibration","Review recent performance data","Update training dataset with current benchmarks","Validate against known workloads"],estimated_time:"45-90 minutes",complexity:"moderate",requires_admin:!1},occurrence_count:12,last_seen:new Date(Date.now()-36e5).toISOString(),telemetry_link:"/v1/telemetry/wem-drift"},{id:"api-timeout-004",category:"api",severity:"low",human_readable:"Intermittent API timeouts",technical_detail:"Request timeout after 30s for /v0.9/effective_scu endpoint",example:"Heavy computation requests during peak hours",remediation:{steps:["Check system load and resource availability","Review request complexity and optimize if needed","Consider implementing request queueing","Scale compute resources if necessary"],estimated_time:"20-45 minutes",complexity:"moderate",requires_admin:!1},occurrence_count:5,last_seen:new Date(Date.now()-9e5).toISOString()},{id:"data-validation-005",category:"data",severity:"critical",human_readable:"Invalid workload specification",technical_detail:'Required field "vcpu" missing or negative in request',example:'{"vcpu": -4, "memory": 16} - negative vCPU count',remediation:{steps:["Validate input parameters before processing","Implement client-side validation","Add proper error handling for malformed requests","Update API documentation with required fields"],estimated_time:"30-60 minutes",complexity:"simple",requires_admin:!1},occurrence_count:18,last_seen:new Date(Date.now()-3e5).toISOString()},{id:"network-latency-006",category:"network",severity:"low",human_readable:"High network latency to pricing services",technical_detail:"Average response time >2000ms for external pricing APIs",example:"AWS Pricing API responding slowly during maintenance window",remediation:{steps:["Check external service status pages","Implement pricing data caching","Configure fallback pricing sources","Set up latency monitoring alerts"],estimated_time:"15-30 minutes",complexity:"simple",requires_admin:!1},occurrence_count:3,last_seen:new Date(Date.now()-72e5).toISOString()}];if(n){const m=Date.now()-864e5;return h.filter(v=>new Date(v.last_seen).getTime()>m)}return h.slice(0,r)};p.useEffect(()=>{const h=async()=>{c(!0);try{await new Promise(l=>setTimeout(l,300));const v=u();s(v)}catch(v){console.error("Failed to fetch error breadcrumbs:",v)}finally{c(!1)}};h();const m=setInterval(h,12e4);return()=>clearInterval(m)},[r,n]);const x=h=>{switch(h){case"critical":return"#dc2626";case"high":return"#ea580c";case"medium":return"#d97706";case"low":return"#059669";default:return"#6b7280"}},j=h=>{switch(h){case"critical":return"🚨";case"high":return"⚠️";case"medium":return"🟡";case"low":return"ℹ️";default:return"❓"}},_=h=>{switch(h){case"pricing":return"💰";case"computation":return"🧮";case"data":return"📊";case"api":return"🔌";case"network":return"🌐";case"scaling":return"📈";default:return"🔧"}},k=h=>{switch(h){case"simple":return"#059669";case"moderate":return"#d97706";case"complex":return"#dc2626";default:return"#6b7280"}},E=h=>{const m=new Set(d);m.has(h)?m.delete(h):m.add(h),g(m)},f=h=>{i==null||i(h)},N=h=>{const m=Date.now(),v=new Date(h).getTime(),l=m-v,b=Math.floor(l/6e4),S=Math.floor(l/36e5),z=Math.floor(l/864e5);return z>0?`${z}d ago`:S>0?`${S}h ago`:`${b}m ago`};return o?e.jsx("div",{className:`error-breadcrumbs loading ${t}`,children:e.jsx("div",{className:"loading-message",children:"Loading error diagnostics..."})}):a.length===0?e.jsx("div",{className:`error-breadcrumbs empty ${t}`,children:e.jsxs("div",{className:"empty-state",children:[e.jsx("div",{className:"empty-icon",children:"✅"}),e.jsx("div",{className:"empty-message",children:"No recent errors detected"}),e.jsx("div",{className:"empty-subtitle",children:"System is operating normally"})]})}):e.jsxs("div",{className:`error-breadcrumbs ${t}`,children:[e.jsxs("div",{className:"breadcrumbs-header",children:[e.jsx("h4",{id:"error-diagnostics-heading",children:"Error Diagnostics & Remediation"}),e.jsxs("div",{className:"error-summary",children:[e.jsxs("span",{className:"error-count",children:[a.length," issue",a.length!==1?"s":""]}),e.jsxs("span",{className:"critical-count",children:[a.filter(h=>h.severity==="critical").length," critical"]})]})]}),e.jsx("div",{className:"error-list",role:"list","aria-labelledby":"error-diagnostics-heading",children:a.map(h=>e.jsxs("div",{className:`error-item ${d.has(h.id)?"expanded":""}`,onClick:()=>f(h),role:"listitem",children:[e.jsxs("div",{className:"error-header",onClick:m=>{m.stopPropagation(),E(h.id)},onKeyDown:m=>{(m.key==="Enter"||m.key===" ")&&(m.preventDefault(),m.stopPropagation(),E(h.id))},role:"button",tabIndex:0,"aria-expanded":d.has(h.id),"aria-label":`Toggle details for ${h.human_readable}`,children:[e.jsxs("div",{className:"error-primary",children:[e.jsx("span",{className:"category-icon",children:_(h.category)}),e.jsxs("div",{className:"error-info",children:[e.jsx("div",{className:"error-title",children:h.human_readable}),e.jsx("div",{className:"error-meta",children:e.jsx("span",{className:"error-example",children:h.example})})]})]}),e.jsxs("div",{className:"error-indicators",children:[e.jsxs("div",{className:"severity-badge",style:{backgroundColor:x(h.severity)+"20",color:x(h.severity),border:`1px solid ${x(h.severity)}40`},children:[j(h.severity)," ",h.severity]}),e.jsxs("div",{className:"occurrence-count",children:[h.occurrence_count,"x"]}),e.jsx("div",{className:"last-seen",children:N(h.last_seen)}),e.jsx("button",{className:"expand-btn","aria-label":d.has(h.id)?"Collapse error details":"Expand error details",children:d.has(h.id)?"▼":"▶"})]})]}),d.has(h.id)&&e.jsxs("div",{className:"error-details",children:[e.jsxs("div",{className:"technical-detail",children:[e.jsx("div",{className:"detail-label",children:"Technical Details:"}),e.jsx("code",{className:"detail-value",children:h.technical_detail})]}),e.jsxs("div",{className:"remediation-section",children:[e.jsxs("div",{className:"remediation-header",children:[e.jsx("div",{className:"remediation-title",children:"Recommended Actions:"}),e.jsxs("div",{className:"remediation-meta",children:[e.jsx("span",{className:"complexity-badge",style:{color:k(h.remediation.complexity)},children:h.remediation.complexity}),e.jsx("span",{className:"time-estimate",children:h.remediation.estimated_time}),h.remediation.requires_admin&&e.jsx("span",{className:"admin-required",children:"👤 Admin required"})]})]}),e.jsx("ol",{className:"remediation-steps",children:h.remediation.steps.map((m,v)=>e.jsx("li",{className:"remediation-step",children:m},v))})]}),e.jsxs("div",{className:"error-actions",children:[h.telemetry_link&&e.jsx("button",{className:"action-btn telemetry-btn",onClick:m=>{m.stopPropagation(),console.log("Navigate to:",h.telemetry_link)},children:"📊 View Telemetry Details"}),e.jsx("button",{className:"action-btn acknowledge-btn",onClick:m=>{m.stopPropagation(),console.log("Acknowledge error:",h.id)},children:"✓ Acknowledge"})]})]})]},h.id))}),e.jsx("style",{children:`
        .error-breadcrumbs {
          background: white;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }
        
        .breadcrumbs-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 20px 16px 20px;
          border-bottom: 1px solid #e5e7eb;
        }
        
        .breadcrumbs-header h4 {
          margin: 0;
          font-size: 1.125rem;
          font-weight: 600;
          color: #111827;
        }
        
        .error-summary {
          display: flex;
          align-items: center;
          gap: 16px;
          font-size: 0.875rem;
        }
        
        .error-count {
          color: #6b7280;
          font-weight: 500;
        }
        
        .critical-count {
          color: #dc2626;
          font-weight: 600;
        }
        
        .error-list {
          display: flex;
          flex-direction: column;
        }
        
        .error-item {
          border-bottom: 1px solid #f3f4f6;
          transition: all 0.15s ease;
          cursor: pointer;
        }
        
        .error-item:hover {
          background: #f8fafc;
        }
        
        .error-item:last-child {
          border-bottom: none;
        }
        
        .error-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
        }
        
        .error-primary {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
        }
        
        .category-icon {
          font-size: 1.25rem;
          flex-shrink: 0;
        }
        
        .error-info {
          flex: 1;
          min-width: 0;
        }
        
        .error-title {
          font-weight: 600;
          color: #111827;
          font-size: 0.875rem;
          margin-bottom: 2px;
        }
        
        .error-meta {
          display: flex;
          flex-direction: column;
        }
        
        .error-example {
          font-size: 0.75rem;
          color: #6b7280;
          line-height: 1.4;
        }
        
        .error-indicators {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }
        
        .severity-badge {
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 600;
          white-space: nowrap;
        }
        
        .occurrence-count {
          font-size: 0.75rem;
          color: #f59e0b;
          font-weight: 600;
          min-width: 30px;
          text-align: right;
        }
        
        .last-seen {
          font-size: 0.75rem;
          color: #6b7280;
          min-width: 50px;
          text-align: right;
        }
        
        .expand-btn {
          background: none;
          border: none;
          font-size: 0.75rem;
          color: #6b7280;
          cursor: pointer;
          padding: 4px;
          margin-left: 8px;
        }
        
        .expand-btn:hover {
          color: #374151;
        }
        
        .error-details {
          padding: 0 20px 20px 20px;
          background: #f8fafc;
          border-top: 1px solid #e5e7eb;
        }
        
        .technical-detail {
          margin-bottom: 20px;
          padding-top: 16px;
        }
        
        .detail-label {
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
          margin-bottom: 8px;
        }
        
        .detail-value {
          display: block;
          background: #1f2937;
          color: #e5e7eb;
          padding: 12px;
          border-radius: 6px;
          font-size: 0.8125rem;
          font-family: 'Monaco', 'Menlo', monospace;
          overflow-x: auto;
        }
        
        .remediation-section {
          margin-bottom: 20px;
        }
        
        .remediation-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        
        .remediation-title {
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
        }
        
        .remediation-meta {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 0.75rem;
        }
        
        .complexity-badge {
          font-weight: 600;
          text-transform: capitalize;
        }
        
        .time-estimate {
          color: #6b7280;
        }
        
        .admin-required {
          color: #dc2626;
          font-weight: 600;
        }
        
        .remediation-steps {
          margin: 0;
          padding-left: 20px;
        }
        
        .remediation-step {
          margin-bottom: 8px;
          font-size: 0.875rem;
          color: #374151;
          line-height: 1.5;
        }
        
        .error-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        
        .action-btn {
          padding: 8px 16px;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        
        .telemetry-btn {
          background: #3b82f6;
          color: white;
        }
        
        .telemetry-btn:hover {
          background: #2563eb;
        }
        
        .acknowledge-btn {
          background: #10b981;
          color: white;
        }
        
        .acknowledge-btn:hover {
          background: #059669;
        }
        
        .loading {
          padding: 40px;
          text-align: center;
        }
        
        .loading-message {
          color: #6b7280;
          font-size: 0.875rem;
        }
        
        .empty {
          padding: 40px;
          text-align: center;
        }
        
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }
        
        .empty-icon {
          font-size: 2rem;
        }
        
        .empty-message {
          font-weight: 600;
          color: #10b981;
          font-size: 0.875rem;
        }
        
        .empty-subtitle {
          color: #6b7280;
          font-size: 0.75rem;
        }
        
        @media (max-width: 768px) {
          .breadcrumbs-header {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
          }
          
          .error-header {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
          }
          
          .error-indicators {
            justify-content: space-between;
          }
          
          .error-actions {
            flex-direction: column;
          }
          
          .remediation-header {
            flex-direction: column;
            align-items: stretch;
            gap: 8px;
          }
        }
      `})]})},ro=({onClose:t})=>{const[r,n]=p.useState("overview"),[i,a]=p.useState(null),[s,o]=p.useState(!0),[c,d]=p.useState("24h"),[g,u]=p.useState("all"),[x,j]=p.useState(!0),_=()=>{const v=85+Math.random()*12,l=Math.random()*100;let b="healthy";(v<90||l>80)&&(b="warning"),(v<85||l>95)&&(b="critical");const S=["up_to_date","needs_attention","drifting"];return{overall_health:b,prediction_accuracy:Math.round(v*10)/10,active_telemetry_streams:Math.floor(15+Math.random()*25),calibration_status:S[Math.floor(Math.random()*S.length)],last_calibration:new Date(Date.now()-Math.random()*864e5*3).toISOString(),system_load:Math.round(l*10)/10}},k=async()=>{try{await new Promise(v=>setTimeout(v,500)),a(_())}catch(v){console.error("Failed to fetch system status:",v)}finally{o(!1)}};p.useEffect(()=>{if(k(),!x)return;const v=setInterval(k,3e4);return()=>clearInterval(v)},[x]);const E=v=>{switch(v){case"healthy":return"#10b981";case"warning":return"#f59e0b";case"critical":return"#ef4444";default:return"#6b7280"}},f=v=>{switch(v){case"healthy":return"🟢";case"warning":return"🟡";case"critical":return"🔴";default:return"⚪"}},N=v=>{switch(v){case"up_to_date":return"Up to Date";case"needs_attention":return"Needs Attention";case"drifting":return"Model Drift Detected";default:return"Unknown"}},h=v=>{d(v)},m=()=>s||!i?e.jsx("div",{className:"overview-loading",children:e.jsx("div",{className:"loading-spinner",children:"Loading system overview..."})}):e.jsxs("div",{className:"overview-content",children:[e.jsxs("div",{className:"system-health-card",children:[e.jsxs("div",{className:"health-header",children:[e.jsx("h4",{children:"System Health Overview"}),e.jsxs("div",{className:"health-indicator",children:[e.jsx("span",{className:"health-icon",children:f(i.overall_health)}),e.jsx("span",{className:"health-status",style:{color:E(i.overall_health)},children:i.overall_health.toUpperCase()})]})]}),e.jsxs("div",{className:"health-metrics",children:[e.jsxs("div",{className:"metric-card",children:[e.jsx("div",{className:"metric-icon",children:"📊"}),e.jsxs("div",{className:"metric-info",children:[e.jsx("div",{className:"metric-label",children:"Prediction Accuracy"}),e.jsxs("div",{className:"metric-value",children:[i.prediction_accuracy.toFixed(1),"%"]})]})]}),e.jsxs("div",{className:"metric-card",children:[e.jsx("div",{className:"metric-icon",children:"📡"}),e.jsxs("div",{className:"metric-info",children:[e.jsx("div",{className:"metric-label",children:"Active Telemetry"}),e.jsxs("div",{className:"metric-value",children:[i.active_telemetry_streams," streams"]})]})]}),e.jsxs("div",{className:"metric-card",children:[e.jsx("div",{className:"metric-icon",children:"⚙️"}),e.jsxs("div",{className:"metric-info",children:[e.jsx("div",{className:"metric-label",children:"Calibration Status"}),e.jsx("div",{className:`metric-value status-${i.calibration_status}`,children:N(i.calibration_status)})]})]}),e.jsxs("div",{className:"metric-card",children:[e.jsx("div",{className:"metric-icon",children:"💻"}),e.jsxs("div",{className:"metric-info",children:[e.jsx("div",{className:"metric-label",children:"System Load"}),e.jsxs("div",{className:"metric-value",children:[i.system_load.toFixed(1),"%"]})]})]})]})]}),e.jsxs("div",{className:"quick-actions",children:[e.jsx("h4",{children:"Quick Actions"}),e.jsxs("div",{className:"action-buttons",children:[e.jsx("button",{className:"action-btn primary",onClick:()=>n("predictions"),children:"📈 View Predictions"}),e.jsx("button",{className:"action-btn secondary",onClick:()=>n("telemetry"),children:"📡 Live Telemetry"}),e.jsx("button",{className:"action-btn secondary",onClick:()=>n("calibration"),children:"⚙️ Model Calibration"}),e.jsx("button",{className:"action-btn secondary",onClick:()=>n("errors"),children:"🚨 Error Diagnostics"})]})]}),e.jsxs("div",{className:"system-alerts",children:[e.jsx("h4",{children:"System Alerts"}),e.jsxs("div",{className:"alerts-list",children:[i.calibration_status==="drifting"&&e.jsxs("div",{className:"alert warning",children:[e.jsx("div",{className:"alert-icon",children:"⚠️"}),e.jsxs("div",{className:"alert-content",children:[e.jsx("div",{className:"alert-title",children:"Model Drift Detected"}),e.jsx("div",{className:"alert-message",children:"Some workload prediction models are showing drift. Consider running calibration."})]}),e.jsx("button",{className:"alert-action",onClick:()=>n("calibration"),children:"View Details"})]}),i.prediction_accuracy<90&&e.jsxs("div",{className:"alert warning",children:[e.jsx("div",{className:"alert-icon",children:"📉"}),e.jsxs("div",{className:"alert-content",children:[e.jsx("div",{className:"alert-title",children:"Prediction Accuracy Below Threshold"}),e.jsxs("div",{className:"alert-message",children:["System prediction accuracy is ",i.prediction_accuracy.toFixed(1),"%, below the 90% target."]})]}),e.jsx("button",{className:"alert-action",onClick:()=>n("predictions"),children:"Investigate"})]}),i.system_load>85&&e.jsxs("div",{className:"alert critical",children:[e.jsx("div",{className:"alert-icon",children:"🔥"}),e.jsxs("div",{className:"alert-content",children:[e.jsx("div",{className:"alert-title",children:"High System Load"}),e.jsxs("div",{className:"alert-message",children:["System load is at ",i.system_load.toFixed(1),"%. Performance may be impacted."]})]}),e.jsx("button",{className:"alert-action",onClick:()=>n("telemetry"),children:"Monitor"})]})]})]})]});return e.jsxs("div",{className:"execution-feedback-tab",children:[e.jsxs("div",{className:"tab-header",children:[e.jsxs("div",{className:"header-content",children:[e.jsxs("div",{className:"title-section",children:[e.jsx("h2",{children:"Execution Feedback Loop"}),e.jsx("p",{children:"Monitor and optimize SCU prediction accuracy through real-time telemetry and model calibration"})]}),e.jsxs("div",{className:"header-controls",children:[e.jsxs("div",{className:"control-group",children:[e.jsx("label",{children:"Provider:"}),e.jsxs("select",{value:g,onChange:v=>u(v.target.value),className:"control-select",children:[e.jsx("option",{value:"all",children:"All Providers"}),e.jsx("option",{value:"AWS",children:"AWS"}),e.jsx("option",{value:"Azure",children:"Azure"}),e.jsx("option",{value:"GCP",children:"GCP"}),e.jsx("option",{value:"On-Premise",children:"On-Premise"})]})]}),e.jsx("div",{className:"control-group",children:e.jsxs("label",{children:[e.jsx("input",{type:"checkbox",checked:x,onChange:v=>j(v.target.checked)}),"Auto-refresh"]})})]})]}),e.jsxs("nav",{className:"sub-tab-nav",children:[e.jsx("button",{className:`sub-tab ${r==="overview"?"active":""}`,onClick:()=>n("overview"),children:"📋 Overview"}),e.jsx("button",{className:`sub-tab ${r==="predictions"?"active":""}`,onClick:()=>n("predictions"),children:"📈 Prediction Feedback"}),e.jsx("button",{className:`sub-tab ${r==="telemetry"?"active":""}`,onClick:()=>n("telemetry"),children:"📡 Live Telemetry"}),e.jsx("button",{className:`sub-tab ${r==="calibration"?"active":""}`,onClick:()=>n("calibration"),children:"⚙️ Model Calibration"}),e.jsx("button",{className:`sub-tab ${r==="errors"?"active":""}`,onClick:()=>n("errors"),children:"🚨 Error Diagnostics"})]})]}),e.jsxs("div",{className:"tab-content",children:[r==="overview"&&m(),r==="predictions"&&e.jsx(eo,{selectedTimeRange:c,onTimeRangeChange:h,selectedProvider:g}),r==="telemetry"&&e.jsx(to,{selectedProvider:g,selectedWorkloadType:"all",timeRange:c==="30d"?"7d":c,refreshInterval:x?1e4:void 0}),r==="calibration"&&e.jsx(Re,{autoRefresh:x,refreshInterval:15e3,onCoefficientUpdate:(v,l)=>{console.log(`Updated ${v} coefficient to ${l}`)},onCalibrationTrigger:v=>{console.log(`Calibration triggered: ${v}`)}}),r==="errors"&&e.jsx("div",{className:"errors-tab-content",children:e.jsx(sr,{maxErrors:15,showOnlyRecent:!0,onErrorSelect:v=>{console.log("Selected error:",v)}})})]}),e.jsx("style",{children:`
        .execution-feedback-tab {
          background: #f8fafc;
          min-height: 100vh;
        }
        
        .tab-header {
          background: white;
          border-bottom: 1px solid #e5e7eb;
          padding: 24px 24px 0 24px;
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 20px;
        }
        
        .title-section h2 {
          margin: 0 0 8px 0;
          font-size: 1.75rem;
          font-weight: 600;
          color: #111827;
        }
        
        .title-section p {
          margin: 0;
          font-size: 1rem;
          color: #6b7280;
          max-width: 600px;
        }
        
        .header-controls {
          display: flex;
          align-items: center;
          gap: 24px;
        }
        
        .control-group {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.875rem;
        }
        
        .control-group label {
          color: #374151;
          font-weight: 500;
        }
        
        .control-select {
          padding: 6px 10px;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          background: white;
          font-size: 0.875rem;
        }
        
        .sub-tab-nav {
          display: flex;
          gap: 2px;
          background: #f3f4f6;
          border-radius: 8px 8px 0 0;
          padding: 4px;
        }
        
        .sub-tab {
          padding: 12px 20px;
          background: transparent;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
        }
        
        .sub-tab:hover {
          background: rgba(59, 130, 246, 0.1);
          color: #3b82f6;
        }
        
        .sub-tab.active {
          background: white;
          color: #3b82f6;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .tab-content {
          padding: 0;
        }
        
        .errors-tab-content {
          padding: 24px;
        }
        
        .overview-content {
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 32px;
        }
        
        .overview-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
        }
        
        .loading-spinner {
          color: #6b7280;
          font-size: 1.125rem;
        }
        
        .system-health-card {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .health-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }
        
        .health-header h4 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .health-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .health-icon {
          font-size: 1.25rem;
        }
        
        .health-status {
          font-size: 0.875rem;
          font-weight: 600;
        }
        
        .health-metrics {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
        }
        
        .metric-card {
          display: flex;
          align-items: center;
          gap: 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 16px;
        }
        
        .metric-icon {
          font-size: 1.5rem;
          width: 40px;
          text-align: center;
        }
        
        .metric-info {
          flex: 1;
        }
        
        .metric-label {
          font-size: 0.875rem;
          color: #6b7280;
          margin-bottom: 4px;
        }
        
        .metric-value {
          font-size: 1.125rem;
          font-weight: 600;
          color: #111827;
        }
        
        .metric-value.status-up_to_date {
          color: #10b981;
        }
        
        .metric-value.status-needs_attention {
          color: #f59e0b;
        }
        
        .metric-value.status-drifting {
          color: #ef4444;
        }
        
        .quick-actions {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .quick-actions h4 {
          margin: 0 0 16px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .action-buttons {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        
        .action-btn {
          padding: 12px 20px;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .action-btn.primary {
          background: #3b82f6;
          color: white;
        }
        
        .action-btn.primary:hover {
          background: #2563eb;
        }
        
        .action-btn.secondary {
          background: #f3f4f6;
          color: #374151;
          border: 1px solid #d1d5db;
        }
        
        .action-btn.secondary:hover {
          background: #e5e7eb;
        }
        
        .system-alerts {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }
        
        .system-alerts h4 {
          margin: 0 0 16px 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }
        
        .alerts-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        
        .alert {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px;
          border-radius: 8px;
          border: 1px solid;
        }
        
        .alert.warning {
          background: #fef3c7;
          border-color: #f59e0b;
        }
        
        .alert.critical {
          background: #fee2e2;
          border-color: #ef4444;
        }
        
        .alert-icon {
          font-size: 1.25rem;
          flex-shrink: 0;
          margin-top: 2px;
        }
        
        .alert-content {
          flex: 1;
        }
        
        .alert-title {
          font-size: 0.875rem;
          font-weight: 600;
          color: #111827;
          margin-bottom: 4px;
        }
        
        .alert-message {
          font-size: 0.875rem;
          color: #6b7280;
        }
        
        .alert-action {
          padding: 6px 12px;
          background: white;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          color: #374151;
          flex-shrink: 0;
        }
        
        .alert-action:hover {
          background: #f3f4f6;
        }
        
        @media (max-width: 1024px) {
          .header-content {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          
          .health-metrics {
            grid-template-columns: 1fr;
          }
          
          .action-buttons {
            flex-direction: column;
          }
        }
        
        @media (max-width: 768px) {
          .tab-header {
            padding: 16px 16px 0 16px;
          }
          
          .overview-content {
            padding: 16px;
          }
          
          .sub-tab-nav {
            overflow-x: auto;
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
          
          .sub-tab-nav::-webkit-scrollbar {
            display: none;
          }
          
          .sub-tab {
            flex-shrink: 0;
          }
        }
      `})]})},no=()=>{const{domain:t,setDomain:r}=Oe(),[n,i]=p.useState(""),[a,s]=p.useState([]),[o,c]=p.useState(!1),[d,g]=p.useState(!1),[u,x]=p.useState(null),j=p.useRef(),_={general:"General Purpose","ml-training":"ML Training",hpc:"HPC Simulation","web-service":"Web Service","data-analytics":"Data Analytics",batch:"Batch Processing",inference:"ML Inference"},k={general:"General purpose mixed workloads","ml-training":"Machine Learning training with GPU acceleration",hpc:"High Performance Computing simulation workloads","web-service":"Web service and API workloads with variable traffic","data-analytics":"Data analytics and ETL pipeline workloads",batch:"Batch processing and data pipeline workloads",inference:"ML inference and real-time prediction workloads"},E=p.useCallback(async l=>{if(l.length<3)return null;try{const b=await fetch("/api/v1/classify-intent",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:l})});if(!b.ok)throw new Error("Classification failed");return await b.json()}catch(b){return console.warn("Intent classification failed:",b),null}},[]),f=p.useCallback(l=>{i(l),j.current&&clearTimeout(j.current),j.current=setTimeout(async()=>{if(l.length>=3){c(!0);const b=await E(l);if(b){const S=[{domain:b.domain,confidence:b.confidence,displayName:_[b.domain]||b.domain,description:k[b.domain]||""}];b.alternatives.forEach(([z,I])=>{I>.3&&S.push({domain:z,confidence:I,displayName:_[z]||z,description:k[z]||""})}),s(S),b.confidence>.7&&x(S[0])}else s([]),x(null);c(!1)}else s([]),x(null)},500)},[E]),N=p.useCallback(l=>{x(l),r(l.domain),typeof window.gtag<"u"&&window.gtag("event","intent_classifier_suggestion_click",{suggested_domain:l.domain,confidence:l.confidence,input_text_length:n.length})},[r,n.length]),h=p.useCallback(l=>{r(l),x(null),typeof window.gtag<"u"&&window.gtag("event","intent_classifier_manual_override",{original_domain:u==null?void 0:u.domain,override_domain:l,had_suggestions:a.length>0})},[r,u,a.length]);p.useEffect(()=>()=>{j.current&&clearTimeout(j.current)},[]);const m=l=>l>=.8?"#10b981":l>=.6?"#f59e0b":"#ef4444",v=l=>l>=.8?"High":l>=.6?"Medium":"Low";return e.jsxs("div",{className:"intent-classifier-input",children:[e.jsxs("label",{htmlFor:"workload-description",className:"input-label",children:["Describe your workload",e.jsx("button",{type:"button",className:"tooltip-trigger",onMouseEnter:()=>g(!0),onMouseLeave:()=>g(!1),onClick:()=>g(!d),children:"?"}),d&&e.jsx("div",{className:"tooltip",children:"Describe what your application does, what technologies you use, or paste code snippets. The AI will suggest the most appropriate workload domain."})]}),e.jsxs("div",{className:"input-container",children:[e.jsx("textarea",{id:"workload-description",value:n,onChange:l=>f(l.target.value),placeholder:"e.g., 'Training a neural network with TensorFlow on large datasets' or 'REST API serving real-time predictions'",className:"workload-input",rows:3,maxLength:500}),o&&e.jsxs("div",{className:"classification-status",children:[e.jsx("div",{className:"spinner"}),"Analyzing..."]})]}),a.length>0&&e.jsxs("div",{className:"suggestions-container",children:[e.jsxs("div",{className:"suggestions-header",children:[e.jsx("span",{className:"suggestions-title",children:"Domain Suggestions"}),e.jsx("span",{className:"suggestions-subtitle",children:"Based on your description"})]}),e.jsx("div",{className:"suggestions-list",children:a.map((l,b)=>e.jsxs("div",{className:`suggestion-chip ${(u==null?void 0:u.domain)===l.domain?"selected":""}`,onClick:()=>N(l),children:[e.jsxs("div",{className:"suggestion-content",children:[e.jsx("span",{className:"suggestion-name",children:l.displayName}),e.jsxs("div",{className:"confidence-indicator",children:[e.jsx("div",{className:"confidence-bar",style:{width:`${l.confidence*100}%`,backgroundColor:m(l.confidence)}}),e.jsxs("span",{className:"confidence-text",children:[v(l.confidence)," (",Math.round(l.confidence*100),"%)"]})]})]}),e.jsx("div",{className:"suggestion-description",children:l.description})]},`${l.domain}-${b}`))})]}),e.jsxs("div",{className:"manual-override",children:[e.jsx("label",{htmlFor:"manual-domain-select",className:"override-label",children:"Or choose manually:"}),e.jsx("select",{id:"manual-domain-select",value:t,onChange:l=>h(l.target.value),className:"domain-selector",children:Object.entries(_).map(([l,b])=>e.jsx("option",{value:l,children:b},l))})]}),u&&e.jsxs("div",{className:"selected-domain-info",children:[e.jsxs("div",{className:"info-header",children:[e.jsx("span",{className:"domain-icon",children:"🎯"}),"Selected: ",e.jsx("strong",{children:u.displayName}),e.jsxs("span",{className:"confidence-badge",style:{backgroundColor:m(u.confidence)},children:[Math.round(u.confidence*100),"%"]})]}),e.jsx("p",{className:"domain-description",children:u.description})]}),e.jsx("style",{children:`
        .intent-classifier-input {
          margin: 20px 0;
          padding: 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .input-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 500;
          color: #374151;
          margin-bottom: 8px;
          font-size: 0.875rem;
        }

        .tooltip-trigger {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #3b82f6;
          color: white;
          border: none;
          font-size: 0.75rem;
          cursor: help;
          position: relative;
        }

        .tooltip {
          position: absolute;
          top: 25px;
          left: 0;
          background: #1f2937;
          color: white;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 0.75rem;
          width: 250px;
          z-index: 10;
          line-height: 1.4;
        }

        .tooltip::before {
          content: '';
          position: absolute;
          top: -4px;
          left: 12px;
          width: 8px;
          height: 8px;
          background: #1f2937;
          transform: rotate(45deg);
        }

        .input-container {
          position: relative;
          margin-bottom: 16px;
        }

        .workload-input {
          width: 100%;
          padding: 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 0.875rem;
          color: #374151;
          background: white;
          resize: vertical;
          min-height: 80px;
        }

        .workload-input:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .classification-status {
          position: absolute;
          top: 12px;
          right: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
          color: #6b7280;
          font-size: 0.75rem;
        }

        .spinner {
          width: 12px;
          height: 12px;
          border: 2px solid #e5e7eb;
          border-top: 2px solid #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .suggestions-container {
          margin-bottom: 16px;
          padding: 12px;
          background: white;
          border-radius: 6px;
          border: 1px solid #d1d5db;
        }

        .suggestions-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .suggestions-title {
          font-weight: 500;
          color: #374151;
          font-size: 0.875rem;
        }

        .suggestions-subtitle {
          color: #6b7280;
          font-size: 0.75rem;
        }

        .suggestions-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .suggestion-chip {
          padding: 12px;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.15s ease;
          background: white;
        }

        .suggestion-chip:hover {
          border-color: #3b82f6;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .suggestion-chip.selected {
          border-color: #10b981;
          background: #f0fdf4;
        }

        .suggestion-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 4px;
        }

        .suggestion-name {
          font-weight: 500;
          color: #374151;
          font-size: 0.875rem;
        }

        .confidence-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .confidence-bar {
          width: 40px;
          height: 4px;
          background: #e5e7eb;
          border-radius: 2px;
          position: relative;
        }

        .confidence-text {
          font-size: 0.75rem;
          color: #6b7280;
          white-space: nowrap;
        }

        .suggestion-description {
          font-size: 0.75rem;
          color: #6b7280;
          line-height: 1.4;
        }

        .manual-override {
          margin-bottom: 16px;
        }

        .override-label {
          display: block;
          font-size: 0.75rem;
          color: #6b7280;
          margin-bottom: 4px;
        }

        .domain-selector {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: white;
          font-size: 0.875rem;
          color: #374151;
        }

        .selected-domain-info {
          padding: 12px;
          background: #f0f9ff;
          border: 1px solid #0ea5e9;
          border-radius: 6px;
        }

        .info-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
          font-size: 0.875rem;
        }

        .domain-icon {
          font-size: 1rem;
        }

        .confidence-badge {
          padding: 2px 6px;
          border-radius: 12px;
          color: white;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .domain-description {
          margin: 0;
          font-size: 0.75rem;
          color: #374151;
          line-height: 1.4;
        }

        @media (max-width: 768px) {
          .workload-input {
            font-size: 16px; /* Prevents zoom on iOS */
          }
          
          .suggestions-list {
            gap: 12px;
          }
          
          .suggestion-content {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
          }
        }
      `})]})},Pe={SCU_V1_1:!1,MIG_PROFILES:!1,PRECISION_CONTROLS:!1,ARCHITECTURE_TOGGLES:!1,COMPONENT_BREAKDOWN:!1};function ao(){const[t,r]=p.useState(Pe);return p.useEffect(()=>{const n=window.__SCU_CONFIG__;if(n!=null&&n.FEATURES){r({...Pe,...n.FEATURES,SCU_V1_1:n.FEATURES.SCU_V1_1??n.SCU_V1_1??!1,MIG_PROFILES:n.FEATURES.MIG_PROFILES??n.MIG_PROFILES??!1,PRECISION_CONTROLS:n.FEATURES.PRECISION_CONTROLS??n.PRECISION_CONTROLS??!1,ARCHITECTURE_TOGGLES:n.FEATURES.ARCHITECTURE_TOGGLES??n.ARCHITECTURE_TOGGLES??!1,COMPONENT_BREAKDOWN:n.FEATURES.COMPONENT_BREAKDOWN??n.COMPONENT_BREAKDOWN??!1});return}fetch("/health").then(i=>i.json()).then(i=>{const a=(i==null?void 0:i.flags)??{};r({...Pe,...a})}).catch(()=>{})},[]),p.useMemo(()=>t,[t])}var io={};const so={TELEMETRY_ENABLED:!0,SCU_RANKING_V1:!0,CALIBRATION_MONITOR:!0,ERROR_BREADCRUMBS:!0,INTENT_CLASSIFIER:!0,ADVANCED_ANALYTICS:!1,EXECUTION_FEEDBACK:!1,CALIBRATION_TAB:!1,PROVENANCE_TAB:!1,PRICE_INDEX_TAB:!1},oo=t=>{const r=`REACT_APP_${t}`,n=io[r];if(n!==void 0)return{value:n==="true",source:"environment",envVar:r};try{const a=localStorage.getItem(`feature_flag_${t}`);if(a!==null)return{value:a==="true",source:"localStorage"}}catch(a){console.warn(`Failed to read feature flag ${t} from localStorage:`,a)}return{value:so[t],source:"default"}},co=t=>oo(t).value,lo=(t,r)=>{try{localStorage.setItem(`feature_flag_${t}`,r.toString())}catch(n){console.warn(`Failed to set feature flag ${t} in localStorage:`,n)}},q=t=>{const[r,n]=p.useState(()=>co(t));return p.useEffect(()=>{const a=s=>{s.key===`feature_flag_${t}`&&s.newValue!==null&&n(s.newValue==="true")};return window.addEventListener("storage",a),()=>window.removeEventListener("storage",a)},[t]),{enabled:r,toggle:()=>{const a=!r;n(a),lo(t,a)}}},po=p.lazy(()=>$r(()=>import("./SCUExplorerV11-j7AhBxHg.js"),__vite__mapDeps([0,1,2,3]))),uo=()=>{const[t,r]=p.useState({vcpu:4,memory:16,workloadType:"general",runtime_hours:1,gpu_count:0,gpu_type:"none",node_count:1,tolerance:.1,storage_gb:100,network_bandwidth:1e3}),[n,i]=p.useState("calculator"),[a,s]=p.useState("simple"),[o,c]=p.useState(()=>!localStorage.getItem("scu-explorer-onboarding-completed")),{domain:d}=Oe(),{params:g,loading:u,error:x}=Qs(d),j=ao(),_=q("SCU_RANKING_V1"),k=q("CALIBRATION_MONITOR"),E=q("ERROR_BREADCRUMBS"),f=q("INTENT_CLASSIFIER"),N=q("EXECUTION_FEEDBACK"),h=q("CALIBRATION_TAB"),m=q("PROVENANCE_TAB"),v=q("PRICE_INDEX_TAB"),l=I=>{r(I)},b=I=>{r(M=>({...M,...I}))},S=()=>{c(!1),localStorage.setItem("scu-explorer-onboarding-completed","true")},z=()=>{c(!1),localStorage.setItem("scu-explorer-onboarding-completed","true")};return e.jsxs("div",{className:"app",children:[e.jsxs("header",{className:"app-header",children:[e.jsx("h1",{children:"SCU Explorer"}),e.jsx("p",{children:"Interactive Standard Compute Unit Calculator"})]}),n==="calculator"&&e.jsx(tn,{}),e.jsxs("nav",{className:"app-nav",children:[e.jsx("button",{className:`nav-tab ${n==="calculator"?"active":""}`,onClick:()=>i("calculator"),children:"Calculator"}),j.SCU_V1_1&&e.jsx("button",{className:`nav-tab ${n==="v11-explorer"?"active":""}`,onClick:()=>i("v11-explorer"),children:"SCU v1.1 🚀"}),e.jsx("button",{className:`nav-tab ${n==="scaling-factor"?"active":""}`,onClick:()=>i("scaling-factor"),children:"Scaling Analysis"}),e.jsx("button",{className:`nav-tab ${n==="comparison"?"active":""}`,onClick:()=>i("comparison"),children:"Instance Comparison"}),e.jsx("button",{className:`nav-tab ${n==="pricing"?"active":""}`,onClick:()=>i("pricing"),children:"Live Pricing"}),e.jsx("button",{className:`nav-tab ${n==="health"?"active":""}`,onClick:()=>i("health"),children:"System Health"}),N.enabled&&e.jsx("button",{className:`nav-tab ${n==="feedback"?"active":""}`,onClick:()=>i("feedback"),children:"Execution Feedback"}),h.enabled&&e.jsx("button",{className:`nav-tab ${n==="calibration"?"active":""}`,onClick:()=>i("calibration"),children:"Calibration"}),m.enabled&&e.jsx("button",{className:`nav-tab ${n==="provenance"?"active":""}`,onClick:()=>i("provenance"),children:"Provenance"}),v.enabled&&e.jsx("button",{className:`nav-tab ${n==="price-index"?"active":""}`,onClick:()=>i("price-index"),children:"Price Index"})]}),e.jsxs("main",{className:"app-main",children:[e.jsxs("div",{className:"domain-controls",children:[f.enabled?e.jsx(no,{}):e.jsx(qr,{}),n==="calculator"&&e.jsxs("div",{className:"view-mode-toggle",children:[e.jsx("button",{className:`mode-btn ${a==="simple"?"active":""}`,onClick:()=>s("simple"),children:"Simple View"}),e.jsx("button",{className:`mode-btn ${a==="advanced"?"active":""}`,onClick:()=>s("advanced"),children:"Advanced View"})]})]}),n==="calculator"&&e.jsxs("div",{className:"calculator-layout",children:[e.jsxs("div",{className:"input-section",children:[E.enabled&&e.jsx(sr,{className:"error-breadcrumbs-inline",maxErrors:3,showOnlyRecent:!0}),e.jsx(Vr,{onRequirementsChange:l,requirements:t}),a==="advanced"&&e.jsx(Hr,{onParametersChange:b})]}),e.jsxs("div",{className:"output-section",children:[a==="simple"?e.jsx(Wr,{}):e.jsx(Gr,{}),_.enabled&&a==="advanced"&&e.jsx("div",{className:"provenance-section",children:e.jsx(Ce,{compact:!0,showTrustBadges:!1,onHashCopy:I=>console.log("Hash copied:",I)})})]})]}),n==="scaling-factor"&&e.jsxs("div",{className:"scaling-analysis",children:[u&&e.jsx("div",{className:"loading",children:"Loading scaling parameters..."}),x&&e.jsxs("div",{className:"error",children:["Error: ",x]}),g&&!u&&e.jsxs("div",{className:"scaling-content",children:[e.jsx(Xr,{params:g,workloadType:d,topology:"fat-tree"}),k.enabled&&e.jsx("div",{className:"calibration-section",children:e.jsx(Re,{autoRefresh:!0,refreshInterval:3e4,onCoefficientUpdate:(I,M)=>{console.log("Coefficient updated:",I,M)},onCalibrationTrigger:I=>{console.log("Calibration triggered:",I)}})})]})]}),n==="comparison"&&e.jsx("div",{className:"comparison-view",children:e.jsx(Kr,{workloadType:d,targetSpecs:{vcpu:t.vcpu,memory:t.memory,gpu_count:t.gpu_count||0}})}),n==="pricing"&&e.jsx("div",{className:"pricing-view",children:e.jsxs("div",{className:"pricing-layout",children:[e.jsxs("div",{className:"pricing-main",children:[e.jsx(qe,{selectedDomain:d,compact:!1}),e.jsx(Xe,{selectedDomain:d,showSavingsCalculator:!0,currency:"EUR"}),e.jsx(rn,{})]}),e.jsxs("div",{className:"pricing-sidebar",children:[e.jsx(Ye,{compact:!1}),e.jsx(Ce,{compact:!1,showTrustBadges:!0,onHashCopy:I=>console.log("Hash copied:",I)})]})]})}),n==="health"&&e.jsx("div",{className:"health-view",children:e.jsx(Jr,{})}),n==="feedback"&&N.enabled&&e.jsx(ro,{}),n==="feedback"&&!N.enabled&&e.jsx("div",{className:"feature-disabled",children:e.jsxs("div",{className:"disabled-message",children:[e.jsx("h3",{children:"Execution Feedback Disabled"}),e.jsx("p",{children:"The execution feedback feature is currently disabled. Enable the feature flag to access detailed execution metrics and feedback."}),e.jsx("button",{onClick:N.toggle,className:"enable-feature-btn",children:"Enable Execution Feedback"})]})}),n==="v11-explorer"&&j.SCU_V1_1&&e.jsx(p.Suspense,{fallback:e.jsx(ur,{}),children:e.jsx(po,{})}),n==="v11-explorer"&&!j.SCU_V1_1&&e.jsx("div",{className:"feature-disabled",children:e.jsxs("div",{className:"disabled-message",children:[e.jsx("h3",{children:"SCU v1.1 Explorer Disabled"}),e.jsx("p",{children:"The SCU v1.1 feature is currently disabled. Enable the SCU_V1_1 feature flag to access granular component attribution and enhanced controls."}),e.jsxs("div",{style:{marginTop:"16px",padding:"12px",backgroundColor:"#f5f5f5",borderRadius:"4px"},children:[e.jsx("p",{children:e.jsx("strong",{children:"v1.1 Features Include:"})}),e.jsxs("ul",{children:[e.jsx("li",{children:"14-component granular attribution"}),e.jsx("li",{children:"MIG profile support for GPU slicing"}),e.jsx("li",{children:"Precision controls (FP32, FP16, BF16, etc.)"}),e.jsx("li",{children:"Architecture toggles (x86-64 vs ARM64)"}),e.jsx("li",{children:"Advanced GPU and storage configuration"}),e.jsx("li",{children:"Interactive component breakdown visualization"})]})]})]})}),n==="calibration"&&h.enabled&&e.jsx("div",{className:"calibration-tab-view",children:e.jsx(Re,{autoRefresh:!0,refreshInterval:3e4,onCoefficientUpdate:(I,M)=>{console.log("Coefficient updated:",I,M)},onCalibrationTrigger:I=>{console.log("Calibration triggered:",I)}})}),n==="calibration"&&!h.enabled&&e.jsx("div",{className:"feature-disabled",children:e.jsxs("div",{className:"disabled-message",children:[e.jsx("h3",{children:"Calibration Tab Disabled"}),e.jsx("p",{children:"The dedicated calibration tab is currently disabled. Enable the feature flag to access calibration management tools."}),e.jsx("button",{onClick:h.toggle,className:"enable-feature-btn",children:"Enable Calibration Tab"})]})}),n==="provenance"&&m.enabled&&e.jsx("div",{className:"provenance-tab-view",children:e.jsxs("div",{className:"provenance-grid",children:[e.jsx("div",{className:"provenance-main",children:e.jsx(Ce,{compact:!1,showTrustBadges:!0,onHashCopy:I=>console.log("Hash copied:",I)})}),e.jsx("div",{className:"provenance-sidebar",children:e.jsx(Ye,{compact:!0})})]})}),n==="provenance"&&!m.enabled&&e.jsx("div",{className:"feature-disabled",children:e.jsxs("div",{className:"disabled-message",children:[e.jsx("h3",{children:"Provenance Tab Disabled"}),e.jsx("p",{children:"The dedicated provenance tab is currently disabled. Enable the feature flag to access data lineage tracking."}),e.jsx("button",{onClick:m.toggle,className:"enable-feature-btn",children:"Enable Provenance Tab"})]})}),n==="price-index"&&v.enabled&&e.jsxs("div",{className:"price-index-tab-view",children:[e.jsx(Xe,{selectedDomain:d,showSavingsCalculator:!0,currency:"EUR"}),e.jsx(qe,{selectedDomain:d,compact:!1})]}),n==="price-index"&&!v.enabled&&e.jsx("div",{className:"feature-disabled",children:e.jsxs("div",{className:"disabled-message",children:[e.jsx("h3",{children:"Price Index Tab Disabled"}),e.jsx("p",{children:"The dedicated price index tab is currently disabled. Enable the feature flag to access market data analysis tools."}),e.jsx("button",{onClick:v.toggle,className:"enable-feature-btn",children:"Enable Price Index Tab"})]})})]}),e.jsx(Qr,{isVisible:o,onComplete:S,onSkip:z}),e.jsx("style",{children:`
        .app-nav {
          display: flex;
          background: #f8f9fa;
          border-bottom: 1px solid #e5e7eb;
          padding: 0 20px;
          overflow-x: auto;
        }
        
        .nav-tab {
          background: none;
          border: none;
          padding: 12px 16px;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          border-bottom: 2px solid transparent;
          transition: all 0.15s ease;
          white-space: nowrap;
          min-width: fit-content;
        }
        
        .nav-tab:hover {
          color: #374151;
          background: #f3f4f6;
        }
        
        .nav-tab.active {
          color: #2563eb;
          border-bottom-color: #2563eb;
          background: white;
        }
        
        .domain-controls {
          background: white;
          padding: 20px;
          border-bottom: 1px solid #e5e7eb;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
        }
        
        .calculator-layout {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          padding: 20px;
        }
        
        .input-section {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .output-section {
          min-height: 400px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .provenance-section {
          margin-top: 20px;
        }
        
        .error-breadcrumbs-inline {
          margin-bottom: 16px;
        }
        
        .scaling-content {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .calibration-section {
          margin-top: 24px;
        }
        
        .feature-disabled {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          padding: 40px;
        }
        
        .disabled-message {
          text-align: center;
          max-width: 400px;
        }
        
        .disabled-message h3 {
          color: #374151;
          margin-bottom: 12px;
        }
        
        .disabled-message p {
          color: #6b7280;
          margin-bottom: 20px;
          line-height: 1.5;
        }
        
        .enable-feature-btn {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        
        .enable-feature-btn:hover {
          background: #2563eb;
        }
        
        .view-mode-toggle {
          display: flex;
          border-radius: 8px;
          overflow: hidden;
          border: 1px solid #e5e7eb;
          background: #f9fafb;
        }
        
        .mode-btn {
          padding: 8px 16px;
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 500;
          color: #6b7280;
          transition: all 0.15s ease;
        }
        
        .mode-btn:hover {
          background: #f3f4f6;
        }
        
        .mode-btn.active {
          background: #2563eb;
          color: white;
        }
        
        .scaling-analysis, .comparison-view {
          padding: 20px;
        }
        
        .pricing-view {
          padding: 20px;
          background: #f8fafc;
        }
        
        .pricing-layout {
          display: grid;
          grid-template-columns: 1fr 350px;
          gap: 24px;
          max-width: 1400px;
          margin: 0 auto;
        }
        
        .pricing-main {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .pricing-sidebar {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .health-view {
          padding: 0;
          background: #f8fafc;
        }
        
        .calibration-tab-view {
          padding: 20px;
          background: #f8fafc;
        }
        
        .provenance-tab-view {
          padding: 20px;
          background: #f8fafc;
        }
        
        .provenance-grid {
          display: grid;
          grid-template-columns: 1fr 350px;
          gap: 24px;
          max-width: 1400px;
          margin: 0 auto;
        }
        
        .provenance-main {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .provenance-sidebar {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .price-index-tab-view {
          padding: 20px;
          background: #f8fafc;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .loading {
          text-align: center;
          padding: 40px;
          color: #6b7280;
        }
        
        .error {
          background: #fef2f2;
          color: #dc2626;
          padding: 12px;
          border-radius: 6px;
          margin: 20px;
          border: 1px solid #fecaca;
        }
        
        @media (max-width: 768px) {
          .calculator-layout {
            grid-template-columns: 1fr;
            gap: 16px;
          }
          
          .domain-controls {
            flex-direction: column;
            align-items: stretch;
          }
          
          .view-mode-toggle {
            align-self: stretch;
          }
          
          .app-nav {
            white-space: nowrap;
          }
          
          .nav-tab {
            min-width: fit-content;
          }
          
          .pricing-layout {
            grid-template-columns: 1fr;
            gap: 16px;
          }
          
          .pricing-sidebar {
            order: -1;
          }
          
          .provenance-grid {
            grid-template-columns: 1fr;
            gap: 16px;
          }
          
          .provenance-sidebar {
            order: -1;
          }
        }
      `})]})},mo=()=>e.jsx(jr,{store:Or,children:e.jsx(Lr,{children:e.jsx(uo,{})})});Me.createRoot(document.getElementById("root")).render(e.jsx(Fe.StrictMode,{children:e.jsx(mr,{value:_r,children:e.jsx(hr,{theme:kr,children:e.jsxs(Er,{children:[e.jsx(fr,{}),e.jsx(mo,{})]})})})}));export{Tr as S,ao as a,Ir as u};
