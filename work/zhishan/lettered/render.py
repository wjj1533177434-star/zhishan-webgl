from check import *
out=Path('../../../outputs/织山_有字连映.mp4')
stage=Path('../../../outputs/织山_有字连映.mp4')
args=[f,'-v','error','-nostdin','-y','-filter_complex_threads','4','-i',master]
filters=[]
for i,(start,end) in enumerate(spans):
 args+=['-threads','1','-framerate','50','-i',str(i)+'.png']
 a,b=round(start*50),round(end*50)
 n=(round(spans[i+1][0]*50) if i<17 else 7850)-a
 fx='scale=out_color_matrix=bt709:out_range=tv,format=yuva420p,loop=loop='+str(n-1)+':size=1:start=0,setpts=N/(50*TB)'
 if i:fx+=',fade=in:s=0:n=22:alpha=1'
 if i<17:fx+=f',fade=out:s={b-a-26}:n=25:alpha=1'
 filters.append(f'[{i+1}:v]{fx}[c{i}]')
filters.append(''.join(f'[c{i}]' for i in range(18))+'concat=n=18:v=1:a=0,settb=1/50,setpts=N[letters]')
filters.append('[0:v][letters]overlay=format=yuv420:alpha=straight:eof_action=pass[v]')
args+=['-filter_complex',';'.join(filters),'-map','[v]','-map','0:a:0','-c:v','libx264','-threads','8','-preset','fast','-crf','15','-pix_fmt','yuv420p','-g','100','-color_trc','bt709','-color_primaries','bt709','-colorspace','bt709','-c:a','copy','-metadata','title=织山 · 苏州缂丝织造技艺（有字连映）','-movflags','+faststart','-progress','encode.log',str(stage)]
subprocess.run(args,check=True)
print(stage.stat().st_size)

