package com.example.aiweb.api;

import com.example.aiweb.api.dto.ChatRequest;
import com.example.aiweb.gemini.GeminiService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.BufferedWriter;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;

@RestController
public class ChatController {
  private final GeminiService geminiService;

  public ChatController(GeminiService geminiService) {
    this.geminiService = geminiService;
  }

  @PostMapping(value = "/api/chat", produces = MediaType.TEXT_PLAIN_VALUE)
  public StreamingResponseBody chat(@RequestBody ChatRequest req) {
    final String message = req != null && req.message != null ? req.message.trim() : "";
    final String model = (req != null && req.model != null && !req.model.isBlank())
        ? req.model.trim()
        : "gemini-3-flash-preview";
    final boolean useSearch = req != null && Boolean.TRUE.equals(req.useSearch);
    final String thinkingLevel = (req != null && req.thinkingLevel != null && !req.thinkingLevel.isBlank())
        ? req.thinkingLevel.trim()
        : "HIGH";

    final boolean hasAttachments = req != null && req.attachments != null && !req.attachments.isEmpty();

    if (message.isEmpty() && !hasAttachments) {
      return outputStream -> {
        try (Writer out = new BufferedWriter(new OutputStreamWriter(outputStream, StandardCharsets.UTF_8))) {
          out.write("Please provide a non-empty message and/or add a file.\n");
          out.flush();
        }
      };
    }

    return outputStream -> {
      try (Writer out = new BufferedWriter(new OutputStreamWriter(outputStream, StandardCharsets.UTF_8))) {
        geminiService.streamText(model, message, thinkingLevel, useSearch, req.attachments, out);
      }
    };
  }
}


