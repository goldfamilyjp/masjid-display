// Prayer time calculation (PrayTimes-style solar math), MWL default, Shafi Asr.
(function (global) {
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  function sin(d){return Math.sin(d*D2R);} function cos(d){return Math.cos(d*D2R);}
  function tan(d){return Math.tan(d*D2R);} function asin(x){return Math.asin(x)*R2D;}
  function acos(x){return Math.acos(x)*R2D;} function atan2(y,x){return Math.atan2(y,x)*R2D;}
  function acot(x){return Math.atan(1/x)*R2D;}
  function fixAngle(a){a%=360;return a<0?a+360:a;}
  function fixHour(a){a%=24;return a<0?a+24:a;}
  function julian(y,m,d){ if(m<=2){y--;m+=12;} var A=Math.floor(y/100),B=2-A+Math.floor(A/4);
    return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5; }
  function sunPosition(jd){ var D=jd-2451545.0;
    var g=fixAngle(357.529+0.98560028*D), q=fixAngle(280.459+0.98564736*D);
    var L=fixAngle(q+1.915*sin(g)+0.020*sin(2*g));
    var e=23.439-0.00000036*D;
    var RA=fixHour(atan2(cos(e)*sin(L),cos(L))/15);
    var decl=asin(sin(e)*sin(L));
    var eqt=q/15-RA; if(eqt>12)eqt-=24; if(eqt<-12)eqt+=24;
    return {declination:decl, equation:eqt}; }
  function midDay(jd,t){ var e=sunPosition(jd+t).equation; return fixHour(12-e); }
  function sunAngleTime(jd,angle,t,lat,dir){ var decl=sunPosition(jd+t).declination;
    var noon=midDay(jd,t);
    var v=(-sin(angle)-sin(decl)*sin(lat))/(cos(decl)*cos(lat));
    v=Math.max(-1,Math.min(1,v));
    return noon + dir*(acos(v)/15); }
  function asrTime(jd,t,lat,factor){ var decl=sunPosition(jd+t).declination;
    var angle=-acot(factor+tan(Math.abs(lat-decl)));
    return sunAngleTime(jd,angle,t,lat,1); }
  // date: JS Date (local). tzOffsetHours e.g. 9 for JST. Returns {fajr,sunrise,dhuhr,asr,maghrib,isha} in decimal hours local.
  function compute(date, lat, lng, tzOffsetHours, fajrAngle, ishaAngle, asrFactor){
    var jd=julian(date.getFullYear(),date.getMonth()+1,date.getDate())-lng/(15*24);
    var t={fajr:5/24,sunrise:6/24,dhuhr:12/24,asr:13/24,maghrib:18/24,isha:18/24};
    var out={};
    for(var i=0;i<2;i++){
      out.fajr=sunAngleTime(jd,fajrAngle,t.fajr,lat,-1);
      out.sunrise=sunAngleTime(jd,0.833,t.sunrise,lat,-1);
      out.dhuhr=midDay(jd,t.dhuhr);
      out.asr=asrTime(jd,t.asr,lat,asrFactor);
      out.maghrib=sunAngleTime(jd,0.833,t.maghrib,lat,1);
      out.isha=sunAngleTime(jd,ishaAngle,t.isha,lat,1);
      for(var k in out) t[k]=out[k]/24;
    }
    var shift=tzOffsetHours-lng/15;
    for(var k2 in out) out[k2]=fixHour(out[k2]+shift);
    return out;
  }
  function fmt(hours){ if(hours==null||isNaN(hours))return "--:--";
    var total=Math.round(hours*60); var h=Math.floor(total/60)%24, m=total%60;
    var ap=h<12?" AM":" PM";var h12=h%12||12;return h12+":"+(m<10?"0":"")+m+ap; }
  function parseHM(s){ if(!s)return null; var p=s.split(":"); return (+p[0])+(+p[1])/60; }
  global.PrayerCalc={compute:compute, fmt:fmt, parseHM:parseHM};
})(typeof window!=="undefined"?window:globalThis);
