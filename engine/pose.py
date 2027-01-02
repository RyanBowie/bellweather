"""Poses the original rig never had. lead.sit, 0 to 1: haunches down, front legs straight, tail round the feet."""

def poses(patch):
    # lead.sway: the body leans over feet that stay where they are. lead.nod: the head tips to one side. Both in radians.
    patch('c.rotation.set(M,.067*B(be)*et,.042*T(be)*et)', 'c.rotation.set(M,.067*B(be)*et,.042*T(be)*et+(lt?.sway??0))')
    patch('c.position.x+=Jt,', 'c.position.x+=Jt-1.3*T(lt?.sway??0),')
    patch('-.104*Ot+.189*ot,"YXZ")', '-.104*Ot+.189*ot+(lt?.nod??0),"YXZ")')
    patch('function jb(i,t){let e=new Ye,n=t??13902881;', '''function sitLeg(i,t,e,n){let{s:o,bind:a,joints:r}=i,[c,l,h]=sm[t],f=a[t],u=T(H*t/10),d=Z(6,10,t),p=o*(.50+.150*u-.150*d),x=l-1.953+.34+.30*d;c+=.10*d;n.makeRotationX(h).setPosition(p-f.x,c-f.y*B(h)+f.z*T(h),x-f.y*T(h)-f.z*B(h));let m=r[t].elements;for(let v=0;v<16;v++)m[v]=Bt(m[v],n.elements[v],e)}function jb(i,t){let e=new Ye,n=t??13902881;''')
    patch('ot&&$t<sm.length&&Zb(jt,$t,ot,yt)', 'ot&&$t<sm.length&&Zb(jt,$t,ot,yt),lt?.sit&&Ee&&$t<sm.length&&sitLeg(jt,$t,lt.sit,yt)')
    patch('+(lt?.reach?.[Wt]??0)', '+(lt?.reach?.[Wt]??0)+(lt?.sit??0)*(Ee?.86:-.44)')
    patch('.847+.054*Xt),ot)),lt?.settle){', '.847+.054*Xt),ot)),lt?.sit&&(mt[1].lerp(k.set(-.44,.24,-1.16),lt.sit),mt[2].lerp(k.set(-.98,.185,-.66),lt.sit),mt[3].lerp(k.set(-1.08,.18,.10),lt.sit),mt[4].lerp(k.set(-.82,.175,.80),lt.sit),mt[5].lerp(k.set(-.24+.035*T(ct*1.1),.19+.05*St(0,T(ct*.7))**8,1.12),lt.sit)),lt?.settle){')
