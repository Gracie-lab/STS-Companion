{
  "name": "UserProgress",
  "type": "object",
  "properties": {
    "lesson_id": {
      "type": "string",
      "description": "ID of the lesson"
    },
    "user_email": {
      "type": "string",
      "description": "Email of the user"
    },
    "completed": {
      "type": "boolean",
      "default": false,
      "description": "Whether user completed the lesson"
    },
    "quiz_answers": {
      "type": "array",
      "items": {
        "type": "integer"
      },
      "description": "User's quiz answer choices (0-based indices)"
    },
    "quiz_score": {
      "type": "number",
      "description": "Quiz score as percentage"
    },
    "open_ended_answers": {
      "type": "string",
      "description": "User's open-ended answers in rich text format"
    },
    "time_spent": {
      "type": "integer",
      "description": "Time spent on lesson in minutes"
    },
    "last_accessed": {
      "type": "string",
      "format": "date-time",
      "description": "Last time user accessed this lesson"
    },
    "last_audio_position_seconds": {
      "type": "number",
      "description": "Last position in seconds for pre-recorded audio"
    },
    "last_tts_segment_index": {
      "type": "integer",
      "description": "Index of the last completed TTS segment"
    }
  },
  "required": [
    "lesson_id",
    "user_email"
  ],
  "rls": {
    "read": {
      "$or": [
        {
          "user_email": "{{user.email}}"
        },
        {
          "user_condition": {
            "role": "admin"
          }
        }
      ]
    },
    "write": {
      "$or": [
        {
          "user_email": "{{user.email}}"
        },
        {
          "user_condition": {
            "role": "admin"
          }
        }
      ]
    }
  }
}