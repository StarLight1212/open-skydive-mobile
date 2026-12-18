package org.opensky;

import java.util.*;

public class ReaderSegmentsTest {
 public static void main(String[] args){
  assert ReaderSegments.split(" \n\r\n ").isEmpty();
  assert ReaderSegments.split("集合。\n票价 12.50 元！\nRoom 3. Exit?").equals(Arrays.asList("集合。","票价 12.50 元！","Room 3.","Exit?"));
  String longText="文".repeat(139)+"😀"+"字".repeat(19859);
  List<String> parts=ReaderSegments.split(longText);
  assert longText.equals(String.join("",parts));
  for(String part:parts){
   assert part.length()<=141;
   assert !Character.isHighSurrogate(part.charAt(part.length()-1));
  }
 }
}
