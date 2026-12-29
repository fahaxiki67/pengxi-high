import * as THREE from 'three';

// 保留原场景树作动画、射线拾取与碰撞的唯一坐标来源。同形构件只提交一份几何。
export function batchCampus(root, avatar, edgeMaterial) {
  const bins = new Map(), edges = [];
  const cube = new THREE.BoxGeometry(), plane = new THREE.PlaneGeometry();
  const vec = new THREE.Vector3(), matrix = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  root.updateWorldMatrix(true, true);
  inverse.copy(root.matrixWorld).invert();
  function collect(m) {
    if (m === avatar || m.userData?.noBatch) return;
    for (const child of m.children) collect(child);
    if (m.isLineSegments && m.material === edgeMaterial) {
      edges.push(m);
      return;
    }
    if (!m.isMesh || m.isInstancedMesh) return;
    const mat = m.material, geo = m.geometry, p = geo.parameters;
    if (Array.isArray(mat)) {
      // 相邻同材质的相对两面共用一组索引。
      const list = geo.groups;
      for (let i = list.length - 1; i > 0; i--) {
        if (mat[list[i].materialIndex] === mat[list[i-1].materialIndex]) {
          list[i-1].count += list[i].count;
          list.splice(i, 1);
        }
      }
      return;
    }
    if (!mat.isMeshStandardMaterial || mat.vertexColors || mat.wireframe) return;
    let shape = geo, scale = null, id = geo.id;
    if (geo.type === 'BoxGeometry') {
      shape = cube; id = 'box'; scale = new THREE.Vector3(p.width,p.height,p.depth);
    } else if (geo.type === 'PlaneGeometry' && p.widthSegments === 1 && p.heightSegments === 1 && !geo.attributes.position.version) {
      shape = plane; id = 'panel'; scale = new THREE.Vector3(p.width,p.height,1);
    } else if (['CylinderGeometry','SphereGeometry','ConeGeometry','TorusGeometry'].includes(geo.type) && !geo.attributes.position.version) {
      id = geo.type + JSON.stringify(p);
    }
    const key = [id, mat.map?.id, mat.emissive.getHex(), mat.side, mat.transparent, mat.opacity,
      mat.depthWrite, mat.alphaTest, mat.metalness, mat.roughness, m.castShadow].join('/');
    if (!bins.has(key)) bins.set(key, {shape, items:[]});
    bins.get(key).items.push({m, scale});
  }
  collect(root);
  const batches = [], solids = new Map();
  for (const {shape,items} of bins.values()) {
    const src=items[0].m, ma=src.material;
    if (items.length < 12 && !ma.transparent && !ma.map && !ma.emissive.getHex() && src.geometry.attributes.normal) {
      const k = [src.castShadow,ma.side,Math.round(ma.metalness*3),Math.round(ma.roughness*4)].join('/');
      if (!solids.has(k)) solids.set(k,[]);
      solids.get(k).push(...items);
      continue;
    }
    if (items.length < 2) continue;
    const first = items[0].m;
    const material = first.material.clone();
    material.color.setHex(0xffffff);
    const mesh = new THREE.InstancedMesh(shape, material, items.length);
    mesh.frustumCulled = false;
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = items.some(({m}) => m.receiveShadow);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, first.material.color);
    for (const {m} of items) m.layers.set(1);
    root.add(mesh);
    batches.push({mesh,items});
  }
  const points = new Float32Array(edges.reduce((n,e)=>n+e.geometry.attributes.position.count*3,0));
  const attr = new THREE.BufferAttribute(points,3).setUsage(THREE.DynamicDrawUsage);
  const outline = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',attr),edgeMaterial);
  outline.frustumCulled = false;
  root.add(outline);
  for (const edge of edges) edge.layers.disable(0);
  function shown(m) {
    for (let n=m;n && n!==root;n=n.parent) if (!n.visible) return false;
    return true;
  }
  const updates = Array.from(solids.values(),list => packSolids(root,list,inverse,shown));
  function sync() {
    root.updateWorldMatrix(true,true);
    inverse.copy(root.matrixWorld).invert();
    for (const update of updates) update();
    for (const {mesh,items} of batches) {
      let count = 0;
      for (const {m,scale} of items) {
        if (!shown(m)) continue;
        matrix.multiplyMatrices(inverse,m.matrixWorld);
        if (scale) matrix.scale(scale);
        mesh.setMatrixAt(count,matrix);
        mesh.setColorAt(count++,m.material.color);
      }
      mesh.visible = count > 0;
      mesh.count = count;
      mesh.material.emissiveIntensity = items[0].m.material.emissiveIntensity;
      if (count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
    let k = 0;
    for (const edge of edges) {
      if (!shown(edge)) continue;
      const src = edge.geometry.attributes.position;
      matrix.multiplyMatrices(inverse,edge.matrixWorld);
      for (let i=0;i<src.count;i++) vec.fromBufferAttribute(src,i).applyMatrix4(matrix).toArray(points,k++*3);
    }
    outline.geometry.setDrawRange(0,k);
    attr.needsUpdate = true;
  }
  sync.audit=()=>{
    const mismatch=[];
    let hidden=0;
    for(const {mesh,items} of batches){
      let i=0;
      for(const {m,scale} of items){
        if(!shown(m)){hidden++;continue}
        matrix.multiplyMatrices(inverse,m.matrixWorld);
        if(scale)matrix.scale(scale);
        const offset=i++*16;
        if(matrix.elements.some((v,k)=>Math.abs(v-mesh.instanceMatrix.array[offset+k])>0.0001))mismatch.push(m.id);
      }
      if(i!==mesh.count||mesh.visible!==(i>0))mismatch.push(mesh.id);
    }
    for(const list of solids.values())for(const item of list){
      if(!shown(item.m))hidden++;
      if(item.visible!==shown(item.m))mismatch.push(item.m.id);
    }
    const expected=edges.reduce((n,e)=>n+(shown(e)?e.geometry.attributes.position.count:0),0);
    if(expected!==outline.geometry.drawRange.count)mismatch.push(outline.id);
    return {hidden,outline:expected,mismatch};
  };
  return sync;
}

// 少量异形石材、屋面和金属件共享顶点缓冲。仅在变换或颜色改变时重新写入。
function packSolids(root, items, inverse, shown) {
  const geo = new THREE.BufferGeometry(), v = new THREE.Vector3();
  const transform = new THREE.Matrix4(), normal = new THREE.Matrix3();
  let vertices = 0, indices = 0;
  for (const item of items) {
    const g = item.m.geometry;
    item.start = vertices;
    vertices += g.attributes.position.count;
    indices += g.index?.count ?? g.attributes.position.count;
    item.prev = new THREE.Matrix4().makeScale(0,0,0);
    item.color = new THREE.Color(-1,-1,-1);
    item.m.layers.set(1);
  }
  const buffer = (n,size) => new THREE.BufferAttribute(new Float32Array(n*size),size).setUsage(THREE.DynamicDrawUsage);
  const coord=buffer(vertices,3), normals=buffer(vertices,3), colors=buffer(vertices,3);
  const index=new THREE.BufferAttribute(vertices>65535?new Uint32Array(indices):new Uint16Array(indices),1).setUsage(THREE.DynamicDrawUsage);
  geo.setIndex(index).setAttribute('position',coord).setAttribute('normal',normals).setAttribute('color',colors);
  const first=items[0].m, mat=first.material.clone();
  mat.vertexColors=true; mat.color.setHex(0xffffff);
  const mesh=new THREE.Mesh(geo,mat);
  mesh.castShadow=first.castShadow; mesh.receiveShadow=true; mesh.frustumCulled=false;
  root.add(mesh);
  return () => {
    let offset=0, dirty=false, tint=false, reindex=false;
    for(const item of items) {
      const {m,start,prev,color}=item, g=m.geometry, a=g.attributes, visible=shown(m);
      if(item.visible!==visible) reindex=true;
      item.visible=visible;
      if(!visible) continue;
      const count=g.index?.count ?? a.position.count;
      if (reindex) for(let j=0;j<count;j++) index.array[offset+j]=start+(g.index?g.index.array[j]:j);
      offset+=count;
      transform.multiplyMatrices(inverse,m.matrixWorld);
      if (!prev.equals(transform)) {
        prev.copy(transform); normal.getNormalMatrix(transform);
        for(let j=0;j<a.position.count;j++) {
          v.fromBufferAttribute(a.position,j).applyMatrix4(transform).toArray(coord.array,3*(start+j));
          v.fromBufferAttribute(a.normal,j).applyNormalMatrix(normal).toArray(normals.array,3*(start+j));
        }
        dirty=true;
      }
      if (!color.equals(m.material.color)) {
        color.copy(m.material.color);
        for(let j=0;j<a.position.count;j++) color.toArray(colors.array,3*(start+j));
        tint=true;
      }
    }
    geo.setDrawRange(0,offset); mesh.visible=offset>0;
    if(dirty) coord.needsUpdate=normals.needsUpdate=true;
    if(tint) colors.needsUpdate=true;
    if(reindex) index.needsUpdate=true;
  };
}
