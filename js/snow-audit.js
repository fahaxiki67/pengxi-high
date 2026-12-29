import * as THREE from 'three';

// 冬季按原构件检查。对实例网格逐个应用矩阵，避免把整片山林算作一个支点。
export function audit(root,registry,supports) {
  root.updateWorldMatrix(true,true);
  const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const top=new THREE.Mesh(undefined,mat),base=new THREE.Mesh(undefined,mat);
  const p=new THREE.Vector3(),ray=new THREE.Raycaster(),inv=root.matrixWorld.clone().invert();
  const down=new THREE.Vector3(0,-1,0),hits=[],entries=[],missing=[];
  const visible=m=>m===root||!!(m?.visible&&visible(m.parent));
  function place(proxy,m,i) {
    proxy.geometry=m.geometry;
    if(m.isInstancedMesh){
      m.getMatrixAt(i,proxy.matrixWorld);
      proxy.matrixWorld.premultiply(m.matrixWorld);
    }else proxy.matrixWorld.copy(m.matrixWorld);
  }
  // 比较雪面采样点与承托网格的竖向间距，枝梢从反向采样。记录最先触及的支点。
  function reaches(a,b,reverse=false){
    const pos=a.geometry.attributes.position;
    const box=a.geometry.type==='BoxGeometry';
    for(let j=0;j<pos.count;j++){
      p.fromBufferAttribute(pos,j);
      // 屋檐和机房雪层略宽于承托面，同时取内圈点。
      if(box){p.x*=.72;p.z*=.72}
      if(a.geometry.type==='ExtrudeGeometry')p.x*=.91;
      p.applyMatrix4(a.matrixWorld);
      ray.ray.origin.copy(p);ray.ray.origin.y+=50;
      ray.ray.direction.copy(down);hits.length=0;
      b.raycast(ray,hits);
      if(hits.length&&hits.some(h=>reverse?h.distance>=49.999:h.distance<=50.001))return true;
    }
    return false;
  }
  for(const [idx,m] of registry.entries()){
    const ref=supports.get(m),single=Array.isArray(ref);
    const candidates=single?ref.slice().reverse():[ref];
    const count=single?1:m.count;
    for(let i=0;i<count;i++){
      place(top,m,i);
      const xyz=new THREE.Vector3().setFromMatrixPosition(top.matrixWorld).applyMatrix4(inv).toArray().map(x=>+x.toFixed(3));
      const kind=single?(m.geometry.type==='SphereGeometry'&&m.geometry.parameters.radius===1?'tree':
        m.geometry.type==='ConeGeometry'&&m.geometry.parameters.radialSegments===7?'pine':
        m.geometry.type==='DodecahedronGeometry'?'rock':'structure'): 'vegetation';
      const support=candidates.find(n=>{
        if(!visible(n)||(!single&&n.count!==count))return false;
        place(base,n,i);
        if(m.geometry.type==='BufferGeometry'&&n.geometry.type==='BufferGeometry'){
          const a=top.geometry.attributes.position,b=base.geometry.attributes.position;
          return a.count>b.count&&Array.from({length:b.count},(_,k)=>k).every(k=>
            a.getX(k)===b.getX(k)&&a.getZ(k)===b.getZ(k)&&a.getY(k)>b.getY(k)&&a.getY(k)-b.getY(k)<.22)&&Array.from({length:a.count-b.count},(_,i)=>i).every(i=>
              a.getY(b.count+i)<b.getY(2*b.count-a.count+i));
        }
        return reaches(top,base)||(kind==='tree'&&single&&reaches(base,top,true));
      });
      const entry={idx,i,xyz,kind,shape:m.geometry.type,support:support?.id,visible:visible(m)};
      entries.push(entry);
      if(!support||!entry.visible)missing.push(entry);
    }
  }
  mat.dispose();
  return {registered:registry.length,groups:registry.filter(n=>n.isInstancedMesh).map(n=>n.count),entries,missing};
}
