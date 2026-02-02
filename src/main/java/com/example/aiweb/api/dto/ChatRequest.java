package com.example.aiweb.api.dto;

import java.util.List;

public class ChatRequest {
  public String message;
  public String model;
  public Boolean useSearch;
  public String thinkingLevel;
  public List<ChatAttachment> attachments;
}


