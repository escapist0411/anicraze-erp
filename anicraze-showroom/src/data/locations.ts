export const locations=[
 {name:'Elpro City Square Mall',context:'Chinchwad',kind:'Mall store',address:'Elpro City Square Mall, Chinchwad Gaon, Pimpri-Chinchwad, Pune, Maharashtra 411033'},
 {name:'Westend Mall',context:'Aundh',kind:'Mall store',address:'Ground Floor, Westend Mall, Wireless Colony, Aundh, Pune, Maharashtra'},
 {name:'Civil Court Metro Station',context:'Pune Metro',kind:'Metro store',address:'Civil Court Metro Station, Pune, Maharashtra'},
 {name:'Swargate Metro Station',context:'Pune Metro',kind:'Metro store',address:'Swargate Metro Station, Pune, Maharashtra'},
 {name:'Kalyani Nagar Metro Station',context:'Pune Metro',kind:'Metro store',address:'Kalyani Nagar Metro Station, Pune, Maharashtra'},
 {name:'Shivaji Nagar Metro Station',context:'Pune Metro',kind:'Metro store',address:'Shivaji Nagar Metro Station, Pune, Maharashtra'},
]
export const locationAnchor=(name:string)=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
export const phone='+91 80105 26600'
export const enquiryUrl=(message:string)=>'https://wa.me/918010526600?text='+encodeURIComponent(message)
