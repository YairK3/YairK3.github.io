/* ===================== flow field to station ===================== */
const FF=new Uint16Array(GW*GH).fill(65535);
{const q=new Int32Array(GW*GH);let h=0,t=0;for(let r=0;r<GH;r++)for(let c=0;c<GW;c++){const i=r*GW+c;if(grid[i])continue;if(Math.hypot((c+.5)*CS-ST.x,(r+.5)*CS-ST.z)<7.5){FF[i]=0;q[t++]=i;}}
 while(h<t){const i=q[h++],c=i%GW,r=(i/GW)|0,nd=FF[i]+1;if(c>0&&!grid[i-1]&&FF[i-1]>nd){FF[i-1]=nd;q[t++]=i-1;}if(c<GW-1&&!grid[i+1]&&FF[i+1]>nd){FF[i+1]=nd;q[t++]=i+1;}if(r>0&&!grid[i-GW]&&FF[i-GW]>nd){FF[i-GW]=nd;q[t++]=i-GW;}if(r<GH-1&&!grid[i+GW]&&FF[i+GW]>nd){FF[i+GW]=nd;q[t++]=i+GW;}}}
