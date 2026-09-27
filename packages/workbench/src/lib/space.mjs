// Perspective projection of real XYZ coordinates, independent of rendering APIs.
export function project3D(point,camera){
 const {yaw,pitch,zoom}=camera,c=Math.cos(yaw),s=Math.sin(yaw);
 const x=point.x*c-point.z*s,z=point.x*s+point.z*c;
 const y=point.y*Math.cos(pitch)+z*Math.sin(pitch);
 const depth=z*Math.cos(pitch)-point.y*Math.sin(pitch);
 const scale=1000/Math.max(300,1000+depth)*zoom;
 return {x:550+x*scale,y:350-y*scale,depth,scale};
}
export function worldPoint(x,z,height,width,depth){
 const scale=760/Math.max(width,depth,1);
 return {x:(x-width/2)*scale,y:height,z:(z-depth/2)*scale};
}
