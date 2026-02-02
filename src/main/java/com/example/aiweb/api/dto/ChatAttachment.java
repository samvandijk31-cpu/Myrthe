package com.example.aiweb.api.dto;

public class ChatAttachment {
  public String name;
  public String mimeType;
  public String text;    // for text-like files
  public String base64;  // for binary (e.g. images)
  public Long size;
}


