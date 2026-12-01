import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Circle, Ellipse, Rectangle, FancyArrowPatch
NAVY='#1F4E79'; MID='#2E6A9E'; LIGHT='#DCE8F4'; BG='#F4F8FC'; TXT='#1F2937'
def fig(w=8,h=8,bg=BG):
    f=plt.figure(figsize=(w,h),dpi=128); ax=f.add_axes([0,0,1,1]); ax.set_xlim(0,100); ax.set_ylim(0,100*h/w); ax.axis('off'); f.patch.set_facecolor(bg); return f,ax
def box(ax,x,y,w,h,t,fc=LIGHT,ec=NAVY,fs=11,tc=TXT,bold=False,r=1.2,lw=1.5):
    ax.add_patch(FancyBboxPatch((x,y),w,h,boxstyle=f"round,pad=0,rounding_size={r}",fc=fc,ec=ec,lw=lw))
    ax.text(x+w/2,y+h/2,t,ha='center',va='center',fontsize=fs,color=tc,fontweight='bold' if bold else 'normal',linespacing=1.3)
def arrow(ax,p,q,t=None,both=False,fs=9,off=(0,0),style='-|>',color=NAVY,rad=0,lw=1.5):
    ax.add_patch(FancyArrowPatch(p,q,arrowstyle='<|-|>' if both else style,mutation_scale=14,color=color,lw=lw,connectionstyle=f'arc3,rad={rad}',shrinkA=0,shrinkB=0))
    if t: ax.text((p[0]+q[0])/2+off[0],(p[1]+q[1])/2+off[1],t,fontsize=fs,ha='center',va='center',color=TXT,bbox=dict(fc=BG,ec='none',pad=1))
def save(f,n): f.savefig(n,dpi=128,facecolor=f.get_facecolor()); plt.close(f)

# ---------- 1 ARCHITECTURE ----------
f,ax=fig(8,8)
ax.text(50,95,'Three-Tier Architecture',ha='center',fontsize=22,color=NAVY,fontweight='bold')
def layer(y,h,title,items):
    box(ax,5,y,90,h,'',fc=MID,ec=NAVY,r=2); ax.text(50,y+h-4.5,title,ha='center',fontsize=15,color='white',fontweight='bold')
    n=len(items); w=(82-(n-1)*3)/n
    for i,t in enumerate(items): box(ax,9+i*(w+3),y+4,w,h-14,t,fc='#4A82B4',ec='white',fs=10.5,tc='white',bold=True)
layer(68,22,'Presentation Layer (Browser)',['HTML','CSS','JavaScript\n(Fetch API)','Role Pages\n(4 dashboards)'])
layer(38,22,'Application Layer (Node.js Server)',['Express\nREST API','JWT Auth +\nRole Middleware','Controllers +\nValidation','Nodemailer\n(Email)'])
layer(8,22,'Data and Service Layer',['MongoDB\nServer','Mongoose\nModels','Gmail SMTP\n(Notice Mail)'])
for xs in (22,40,60,78): arrow(ax,(xs,68),(xs,60),both=True,lw=2.5)
for xs in (28,50,72): arrow(ax,(xs,38),(xs,30),both=True,lw=2.5)
ax.text(50,3,'MongoDB Compass is only a viewer of the MongoDB Server',ha='center',fontsize=9.5,style='italic',color=NAVY)
save(f,'architecture.png')

# ---------- 2 USE CASE ----------
f,ax=fig(8,8,'white')
ax.add_patch(Rectangle((27,3),46,92,fc='white',ec='black',lw=1.5)); ax.text(50,97.5,'College Dispensary Management System',ha='center',fontsize=13)
def uc(x,y,t): ax.add_patch(Ellipse((x,y),19,7,fc='white',ec='black',lw=1.2)); ax.text(x,y,t,ha='center',va='center',fontsize=8.5,linespacing=1.15)
def actor(x,y,n):
    ax.add_patch(Circle((x,y+7),1.8,fc='white',ec='black',lw=1.3))
    for (a,b,c,d) in [(x,y+5.2,x,y),(x-3,y+3.5,x+3,y+3.5),(x,y,x-2.5,y-4),(x,y,x+2.5,y-4)]: ax.plot([a,c],[b,d],'k',lw=1.3)
    ax.text(x,y-7,n,ha='center',fontsize=10)
def link(a,b): ax.plot([a[0],b[0]],[a[1],b[1]],'k',lw=0.9)
L=[(38,88,'Sign up / Login'),(38,78,'View Doctor\nAvailability'),(38,68,'Request / Cancel\nAppointment'),(38,58,'View Own Medical\nHistory'),(38,48,'View Rest Notices'),
   (62,88,'Set Availability\nSlots'),(62,78,'Approve / Reject\nRequests'),(62,68,'Record Consultation'),(62,58,'Send Bed-Rest\nNotice'),
   (62,44,'View Branch Notices'),(62,34,'Acknowledge Notice'),(38,30,'Manage Students\nand Doctors'),(38,20,'Manage Departments\nand Coordinators'),(38,10,'Configure System\nSettings')]
for x,y,t in L: uc(x,y,t)
actor(10,70,'Student'); actor(90,72,'Doctor'); actor(90,36,'Coordinator'); actor(10,22,'Admin')
for i in range(5): link((12,72),(28.5,L[i][1]))
for i in (5,6,7,8): link((88,74),(71.5,L[i][1]))
for i in (9,10): link((88,38),(71.5,L[i][1]))
for i in (11,12,13): link((12,24),(28.5,L[i][1]))
save(f,'usecase.png')

# ---------- 3 WORKFLOW ----------
f,ax=fig(8,8,'#F7FAFD')
ax.add_patch(FancyBboxPatch((2,2),96,96,boxstyle="round,pad=0,rounding_size=2",fc='#F7FAFD',ec=NAVY,lw=1.5))
ax.text(50,94,'PROJECT DEVELOPMENT WORKFLOW (10 PHASES)',ha='center',fontsize=14,color=NAVY,fontweight='bold')
S=[('PHASE 1: SETUP AND DATABASE CONNECTION','Install tools, create Express server, connect to MongoDB'),
('PHASE 2: SCHEMA AND SEED DATA','Design 7 collections with Mongoose, add sample data'),
('PHASE 3: AUTHENTICATION API','Signup/login, bcrypt hashing, JWT, student ID validation'),
('PHASE 4: LOGIN AND SIGNUP UI','Responsive theme, wellness quotes, client-side validation'),
('PHASE 5: ADMIN MODULE','Manage users, departments, coordinators, settings'),
('PHASE 6: DOCTOR MODULE','Availability slots, approve or reject requests'),
('PHASE 7: STUDENT MODULE','View availability, book, track status, own history'),
('PHASE 8: CONSULTATION AND NOTICES','Medical records, bed-rest notice, coordinator role, email'),
('PHASE 9: TESTING AND BUG FIXING','Unit, API, integration and manual tests'),
('PHASE 10: DOCUMENTATION AND DEMO','Report, presentations, final demonstration')]
y=84; hh=7.2
for i,(a,b) in enumerate(S):
    ax.add_patch(Rectangle((6,y-hh),88,hh,fc='#DCE8F4',ec=NAVY,lw=1)); ax.add_patch(Rectangle((6,y-2.6),88,2.6,fc=MID,ec=NAVY,lw=1))
    ax.text(50,y-1.3,a,ha='center',va='center',fontsize=9.5,color='white',fontweight='bold'); ax.text(50,y-4.9,b,ha='center',va='center',fontsize=8.8)
    if i<9: arrow(ax,(50,y-hh),(50,y-hh-0.9),lw=2)
    y-=hh+0.95
save(f,'workflow.png')

# ---------- 4 DFD ----------
f,ax=fig(8,8)
ax.text(50,97,'Level-1 DFD: College Dispensary Management System',ha='center',fontsize=14,fontweight='bold')
def ent(x,y,t,w=17,h=6): box(ax,x,y,w,h,t,fc='#C9D9EA',fs=9.5,bold=True,r=0.4)
def proc(x,y,t,n): ax.add_patch(Circle((x,y),8.2,fc='#E6EEF7',ec=NAVY,lw=1.8)); ax.text(x,y+1.2,t,ha='center',va='center',fontsize=8.3,fontweight='bold',linespacing=1.15); ax.text(x,y-5,n,ha='center',fontsize=8)
def store(x,y,n,t,w=22): ax.add_patch(Rectangle((x,y),w,5,fc='white',ec=NAVY,lw=1.4)); ax.add_patch(Rectangle((x,y),5,5,fc=LIGHT,ec=NAVY,lw=1.4)); ax.text(x+2.5,y+2.5,n,ha='center',va='center',fontsize=8); ax.text(x+5+(w-5)/2,y+2.5,t,ha='center',va='center',fontsize=7.6,fontweight='bold')
def ar(p,q,t=None,fr=0.5,off=(0,0),both=False,fs=8):
    ax.add_patch(FancyArrowPatch(p,q,arrowstyle='<|-|>' if both else '-|>',mutation_scale=13,color=NAVY,lw=1.3,shrinkA=0,shrinkB=0))
    if t: ax.text(p[0]+(q[0]-p[0])*fr+off[0],p[1]+(q[1]-p[1])*fr+off[1],t,fontsize=fs,ha='center',va='center',bbox=dict(fc=BG,ec='none',pad=1))
ent(3,74,'STUDENT'); ent(80,74,'DOCTOR'); ent(3,43,'ADMIN'); ent(80,5,'COORDINATOR')
proc(50,88,'Authentication\nand Access','1.0'); proc(50,66,'Slots and\nAppointments','2.0'); proc(50,44,'Consultation\nand Records','3.0'); proc(50,22,'Bed-Rest\nNotice','4.0'); proc(28,46,'Account\nManagement','5.0')
store(3,86,'D1','USERS'); store(3,28,'D1','USERS'); store(3,15,'D5','COORDINATORS'); store(79,63.5,'D2','SLOTS / APPTS',18); store(79,41.5,'D3','MED. RECORDS',18); store(79,19.5,'D4','NOTICES',18)
ar((20,77),(42,86),'Login / Signup',0.35,(0,2.3)); ar((80,77),(57.5,87),'Login',0.5,(0,2.3))
ar((25,88.5),(41.8,88),'Verify user',0.5,(0,2.5),both=True)
ar((20,75),(42.5,67.5),'Book / view slots',0.6,(1,-2.2)); ar((80,74.5),(57.5,69),'Set slots, approve / reject',0.55,(3,2.8))
ar((58,66),(79,66),'Slot status',0.5,(0,-2.3),both=True)
ar((43.5,48),(13,73.5),'Own history',0.62,(-5,0))
ar((80,74),(57,47),'Diagnosis, notes',0.72,(-9,0)); ar((58,44),(79,44),'Save record',0.5,(0,-2.2))
ar((80,73.5),(56.5,25),'Bed rest + days',0.22,(4,-1))
ar((58,22),(79,22),'Save notice',0.5,(0,2.2)); ar((25,17.5),(42,20),'Find coordinator',0.45,(0,-2.4))
ar((57.5,17),(81,10),'Notice + email',0.5,(2,2.5))
ar((17,46),(19.8,46)); ax.text(18.4,51,'Manage',fontsize=8,ha='center')
ar((24,40),(14,33.2),'',both=True); ar((30,38),(24,20),'',both=True)
save(f,'dfd.png')

# ---------- 5 ER ----------
f,ax=fig(10,10)
ax.text(50,97,'Entity Relationship Diagram (MongoDB Collections)',ha='center',fontsize=15,fontweight='bold',color=NAVY)
def ent2(x,y,w,name,attrs,fs=7.6):
    h=4.6+len(attrs)*2.55
    ax.add_patch(Rectangle((x,y-h),w,h,fc='white',ec=NAVY,lw=1.5)); ax.add_patch(Rectangle((x,y-4.2),w,4.2,fc=MID,ec=NAVY,lw=1.5))
    ax.text(x+w/2,y-2.1,name,ha='center',va='center',color='white',fontweight='bold',fontsize=9.5)
    for i,a in enumerate(attrs): ax.text(x+1.2,y-6.2-i*2.55,a,fontsize=fs,va='center',fontfamily='monospace',fontweight='bold' if a.startswith('_id') else 'normal')
ent2(3,90,27,'users',['_id (PK)','role','name','email (unique)','studentId (unique)','admissionYear','branchCode','specialization','phone','coordinatorRef (FK)','passwordHash','isActive'])
ent2(3,44,27,'coordinators',['_id (PK)','name','email','phone','branchCode (unique)','department','isActive'])
ent2(37,90,26,'slots',['_id (PK)','doctor (FK users)','date','startTime','endTime','status'])
ent2(37,65,26,'appointments',['_id (PK)','student (FK users)','doctor (FK users)','slot (FK slots)','reason','status','doctorRemark'])
ent2(37,20,26,'settings',['_id (PK)','key (unique)','value','description'])
ent2(70,90,27,'medicalrecords',['_id (PK)','student (FK users)','doctor (FK users)','appointment (FK)','visitDate','diagnosis','notes','prescription'])
ent2(70,62,27,'notices',['_id (PK)','student (FK users)','doctor (FK users)','coordinator (FK)','appointment (FK, unique)','studentName','studentIdText','branchCode','reasonCategory','restDays','startDate','status'])
def rel(p,q,t,pos,fs=7.5):
    ax.add_patch(FancyArrowPatch(p,q,arrowstyle='-|>',mutation_scale=12,color='#B45309',lw=1.4,shrinkA=0,shrinkB=0))
    ax.text(pos[0],pos[1],t,fontsize=fs,ha='center',va='center',color='#B45309',bbox=dict(fc=BG,ec='none',pad=0.8))
rel((37,85),(30,85),'doctor',(33.5,87.5))
rel((37,59),(30,59),'student, doctor',(33.5,61.5),fs=6.5)
rel((50,65),(50,70.1),'slot',(54.5,67.6))
rel((70,80),(63,58),'appointment',(66.5,69.5),fs=6.5)
rel((70,55),(63,55),'appointment',(66.5,57.5),fs=6.5)
rel((70,32),(30,32),'coordinator',(50,34.2))
rel((16,54.8),(16,44),'coordinatorRef',(25,49.5))
ax.text(50,3,'PK = primary key,  FK = reference to another collection (student/doctor references to users are listed in the attributes).',ha='center',fontsize=7.8,style='italic')
ax.text(50,0.8,'The notices collection deliberately has no diagnosis or notes field.',ha='center',fontsize=7.8,style='italic')
save(f,'erdiagram_accurate.png')
