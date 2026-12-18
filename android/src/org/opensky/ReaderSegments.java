package org.opensky;

import java.util.ArrayList;
import java.util.List;

final class ReaderSegments {
 static List<String> split(String text){
  List<String> parts=new ArrayList<>();
  int start=0;
  for(int end=0;end<text.length();){
   int point=text.codePointAt(end);
   end+=Character.charCount(point);
   if(end-start>=140||"。！？!?；;\n".indexOf(point)>=0||end==text.length()||
      (point=='.'&&Character.isWhitespace(text.charAt(end)))||
      (end-start>=85&&" ，,、".indexOf(point)>=0)){
    String part=text.substring(start,end).trim();
    if(!part.isEmpty())parts.add(part);
    start=end;
   }
  }
  return parts;
 }
}
