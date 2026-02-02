package com.example.aiweb.gemini;

import com.example.aiweb.api.dto.ChatAttachment;
import com.google.genai.Client;
import com.google.genai.ResponseStream;
import com.google.genai.types.Content;
import com.google.genai.types.GenerateContentConfig;
import com.google.genai.types.GenerateContentResponse;
import com.google.genai.types.GoogleSearch;
import com.google.genai.types.Part;
import com.google.genai.types.ThinkingConfig;
import com.google.genai.types.Tool;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.Writer;
import java.util.Base64;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class GeminiService {
  private final Client client;

  public GeminiService() {
    String apiKey = System.getenv("GEMINI_API_KEY");
    if (apiKey == null || apiKey.isBlank()) {
      throw new IllegalStateException("Missing GEMINI_API_KEY environment variable.");
    }
    this.client = Client.builder().apiKey(apiKey).build();
  }

  public void streamText(
      String model,
      String userMessage,
      String thinkingLevel,
      boolean useGoogleSearchTool,
      List<ChatAttachment> attachments,
      Writer out
  ) throws IOException {
    List<Part> userParts = new ArrayList<>();
    if (userMessage != null && !userMessage.isBlank()) {
      userParts.add(Part.fromText(userMessage));
    }

    if (attachments != null) {
      for (ChatAttachment a : attachments) {
        if (a == null) continue;
        String name = a.name != null ? a.name : "file";
        String mime = a.mimeType != null ? a.mimeType : "application/octet-stream";

        if (a.text != null && !a.text.isBlank()) {
          // Keep it readable for the model; the UI already shows the file name.
          userParts.add(Part.fromText("Bestand: " + name + "\n\n" + a.text));
          continue;
        }

        if (a.base64 != null && !a.base64.isBlank()) {
          try {
            byte[] bytes = Base64.getDecoder().decode(a.base64);
            userParts.add(Part.fromBytes(bytes, mime));
          } catch (IllegalArgumentException ignored) {
            userParts.add(Part.fromText("Bestand (kon base64 niet lezen): " + name));
          }
        }
      }
    }

    List<Content> contents = List.of(
        Content.builder()
            .role("user")
            .parts(userParts)
            .build()
    );

    List<Tool> tools = new ArrayList<>();
    if (useGoogleSearchTool) {
      tools.add(
          Tool.builder()
              .googleSearch(GoogleSearch.builder().build())
              .build()
      );
    }

    GenerateContentConfig.Builder configBuilder = GenerateContentConfig.builder()
        .thinkingConfig(
            buildThinkingConfig(thinkingLevel)
        );
    if (!tools.isEmpty()) {
      configBuilder.tools(tools);
    }

    GenerateContentConfig config = configBuilder.build();

    ResponseStream<GenerateContentResponse> responseStream =
        client.models.generateContentStream(model, contents, config);

    try {
      for (GenerateContentResponse res : responseStream) {
        if (res.candidates().isEmpty()
            || res.candidates().get().isEmpty()
            || res.candidates().get().get(0).content().isEmpty()
            || res.candidates().get().get(0).content().get().parts().isEmpty()
            || res.candidates().get().get(0).content().get().parts().get().isEmpty()) {
          continue;
        }

        List<Part> parts = res.candidates().get().get(0).content().get().parts().get();
        for (Part part : parts) {
          String text = part.text().orElse(null);
          if (text == null || text.isEmpty()) continue;
          out.write(text);
          out.flush();
        }
      }
    } finally {
      responseStream.close();
    }
  }

  private static ThinkingConfig buildThinkingConfig(String thinkingLevel) {
    // google-genai:1.0.0 supports thinkingBudget (int), not "thinkingLevel" string.
    // We map a human-friendly "LOW/MEDIUM/HIGH" to a reasonable budget. If unknown, omit.
    if (thinkingLevel == null) {
      return ThinkingConfig.builder().build();
    }

    String lvl = thinkingLevel.trim().toUpperCase(Locale.ROOT);
    Integer budget = switch (lvl) {
      case "LOW" -> 128;
      case "MEDIUM" -> 512;
      case "HIGH" -> 1024;
      default -> null;
    };

    ThinkingConfig.Builder b = ThinkingConfig.builder();
    if (budget != null) {
      b.thinkingBudget(budget);
    }
    return b.build();
  }
}


