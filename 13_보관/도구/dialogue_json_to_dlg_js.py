import json
d=json.load(open('/home/claude/airport-story/13_보관/대화데이터_원본/airport_npc_dialogue_trees_v2.json',encoding='utf-8'))
IDM={'noa':'noah','ijun':'ij','doctor_choi':'doc','mir':'miru','byeol':'astro2','radio':'ham','stylist':'sty','haneul':'sky','beagle':'@beagle','cat_orange':'@tabby','fox_cub':'@foxcub','pippo':'@pippo'}
mp=lambda k:IDM.get(k,k)
EMO={'neutral':0,'smile':1,'surprise':2,'sad':3,'angry':4}
T={}
for n in d['npcs']:
  k=mp(n['npc_id']);L=[]
  for q in n['dialogues']:
    N={}
    for nid,nd in q['nodes'].items():
      o={'e':EMO.get(nd.get('emotion','neutral'),0),'x':nd['text']}
      if nd.get('choices'):o['c']=[[c['text'],c['next_node']] for c in nd['choices']]
      N[nid]=o
    c=q['conditions'];L.append({'id':q['id'],'t':q['topic'],'d':c.get('min_day',1),'h':c.get('min_hearts',0),'s':q['start_node'],'n':N})
  T[k]=L
WD={'토요일':5,'월요일':0}
EP=[]
for e in d['episodes']:
  th=e['time_hint'];wd=None
  for w,v in WD.items():
    if w in th:wd=v;th=th.replace(w,'').strip()
  a,b=th.split('~');h0=int(a[:2])+int(a[3:5])/60;h1=int(b[:2])+int(b[3:5])/60
  title=e['title']
  st=[]
  for s in e['steps']:
    cm=[]
    for c in s.get('commands',[]):
      c=dict(c);op=c.pop('op')
      if 'actor' in c:c['actor']=mp(c['actor'])
      if 'target' in c:t=c['target'];c['target']='^sky' if t=='sky' else mp(t)
      cm.append([op,c])
    if s['type']=='dialogue':st.append({'sp':mp(s['speaker']),'e':EMO.get(s.get('emotion','neutral'),0),'x':s['text'],'c':cm})
    elif s['type']=='end':st.append({'end':1})
    else:st.append({'c':cm})
  EP.append({'id':e['id'],'ti':title,'a':[mp(x) for x in e['actors']],'loc':e['location_hint'],'h0':h0,'h1':h1,'wd':wd,'d':e['conditions']['min_day'],'x':e['conditions']['extra'],'ph':e.get('photo_id'),'st':st})
out='/* 주민 선택형 대화 %d개 + 구경하는 사건 %d개 (airport_npc_dialogue_trees_v2.json에서 변환, 12/27 보완) — ID는 게임 주민 ID로 바꿈 */\nwindow.DLG='%(sum(len(v) for v in T.values()),len(EP))+json.dumps({'talk':T,'ep':EP},ensure_ascii=False,separators=(',',':'))+';'
open('/home/claude/airport-story/b/dlg.js','w',encoding='utf-8').write(out)
print(len(out.encode()),len(T),len(EP))
