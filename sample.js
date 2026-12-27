const street = {
  version:1, title:'行道树春季巡查',
  description:'沿玉兰路从东往西走。每棵树填一张，编号看树干北侧的铝牌。',
  fields:[
    {id:'f1',type:'text',label:'树牌编号',hint:'保留短横线，例如 YL-037。',required:true},
    {id:'f2',type:'number',label:'胸径（厘米）',hint:'距地面 1.3 米处量取。',required:true,min:1,max:300},
    {id:'f3',type:'radio',label:'树干情况',hint:'',required:true,options:['未见异常','树皮破损','有蛀孔']},
    {id:'f4',type:'memo',label:'破损位置',hint:'写明方向、离地高度和大致面积。',required:true,when:{id:'f3',value:'树皮破损'}},
    {id:'f5',type:'multi',label:'周边设施',hint:'可多选。',required:false,options:['护栏','支撑架','树池盖板','坐凳']},
    {id:'f6',type:'date',label:'巡查日期',hint:'',required:true}
  ]
};
