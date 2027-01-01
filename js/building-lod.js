import * as THREE from 'three';

// 校园局部坐标。每个子盒分别记录中心 X/Z、底面、宽高深及朝向。
const subBoxes = {
  gate: [[152,-29,2.35,11,8,24],[155,-50,2.35,3,3.4,19]],
  admin: [[78,-88,2.35,66,18,14],[119,-86.6,2.35,22,18,15,-.22],[75,-74,2.35,52,3,3]],
  planet: [[37,-87.5,3.75,13,16,13]],
  wenchang: [[3,-36,5.4,16,26,126],...[-92,-64,-38,-12,20].map(z=>[-34,z,5.4,66,20,13,z===-92?.12:0])],
  gym: [[-4,122,5.4,62,25,86]],
  huaixi: [[-117.5,-62,9,1,8,14],[-126.8,-56,9,3,4,16],[-150.2,-61.5,9,9,7,9]],
  lab: [[-155,20,9,92,21,14],[-155,-26,9,92,21,14],[-162,-3,9,12,16,34]],
  yifu: [[-166,-90,9,50,19,14],[-133,-89,9,25,20,16]],
  zhl: [[-168,108,9,54,20,18]],
  canteen: [[-158,-134,14.2,52,15,24]],
  dorms: [[-232,-102,14.2,44,23,20,.2],[-244,-12,14.2,82,23,21,Math.PI/2],[-216,73,14.2,66,23,21,.22]],
  stand: [[40,88,.55,11,5,120]]
};
function distance(p,[x,z,y,w,h,d,rotY=0]) {
  const dx=p.x-x,dz=p.z-z,c=Math.cos(rotY),s=Math.sin(rotY);
  return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-w/2),Math.max(0,y-p.y,p.y-y-h),
    Math.max(0,Math.abs(dx*s+dz*c)-d/2));
}

export function buildingLOD(root,mobile,hide) {
  const nearM=mobile?105:155,farM=mobile?130:195,maxActive=mobile?3:8,maxCached=maxActive+2;
  const eye=new THREE.Vector3(), loading=new Set(), failed=new Set();
  let loader, peak=0, evictions=0, tick=0, swaps=0;
  const groups=Object.entries(subBoxes).map(([id,boxes])=>({
    id,boxes,original:hide.get(id),lit:[],active:false,last:0,model:null
  }));
  async function load(g) {
    loading.add(g.id);
    peak=Math.max(peak,loading.size);
    try {
      loader ??= import('three/addons/loaders/GLTFLoader.js?v=34').then(({GLTFLoader})=>new GLTFLoader());
      const {scene} = await (await loader).loadAsync(new URL('../assets/models/px_'+g.id+'.glb?v=34',import.meta.url).href);
      scene.visible=false;
      scene.traverse(m=>{
        if(!m.isMesh)return;
        if(!m.isInstancedMesh||!m.count||!m.instanceColor||m.material.map)throw Error('模型实例或材质异常 '+g.id);
        m.castShadow=m.receiveShadow=true;
        if(m.material.name==='windows'){
          m.material.emissive.setHex(0xffcb70);
          g.lit.push(m.material);
        }
      });
      if(!scene.children.length)throw Error('空模型 '+g.id);
      g.model=scene;
      root.add(scene);
    } catch(error) {
      failed.add(g.id);
      console.error('楼栋加载失败，保留原景',g.id,error);
    } finally {
      loading.delete(g.id);
    }
  }
  function evict(g) {
    root.remove(g.model);
    const resources=new Set();
    g.model.traverse(m=>{
      if(!m.isMesh)return;
      m.dispose();
      resources.add(m.geometry);
      resources.add(m.material);
    });
    for(const res of resources)res.dispose();
    g.model=null;g.lit.length=0;evictions++;
  }
  function update(camera,teaching,dorm) {
    tick++;
    root.worldToLocal(eye.copy(camera.position));
    for(const g of groups) {
      g.dist=Math.min(...g.boxes.map(b=>distance(eye,b)));
      // 容量边界也留裕量，避免邻近楼栋在等距时来回抢占。
      g.score=g.dist-(g.active?3:0);
    }
    const desired=groups.filter(g=>eye.y<155&&g.dist<=(g.active?farM:nearM))
      .sort((a,b)=>a.score-b.score).slice(0,maxActive);
    const before=swaps;
    for(const g of groups) {
      const on=desired.includes(g)&&!!g.model;
      if(on){
        g.last=tick;
        for(const mat of g.lit)mat.emissiveIntensity=g.id==='dorms'?dorm:teaching;
      }
      // 异步回调只交付隐藏模型，在同一帧内切换原件、轮廓、合批和阴影。
      if(on===g.active)continue;
      g.active=g.model.visible=on;
      for(const m of g.original)m.visible=!on;
      swaps++;
    }
    const cache=groups.filter(g=>g.model).sort((a,b)=>a.last-b.last);
    while(cache.length>maxCached)evict(cache.shift());
    for(const g of desired) {
      if(loading.size>=3)break;
      if(!g.model&&!loading.has(g.id)&&!failed.has(g.id))load(g);
    }
    return swaps!==before;
  }
  const stats=()=>({
    nearM,farM,maxActive,maxCached,peak,evictions,swaps,loading:[...loading],failed:[...failed],
    eye:eye.toArray(),groups:groups.map(g=>({
      id:g.id,dist:g.dist,active:g.active,cached:!!g.model,originals:g.original.length,
      mismatch:g.original.some(m=>m.visible===g.active)||!!g.model?.visible!==g.active
    }))
  });
  return {update,stats};
}
