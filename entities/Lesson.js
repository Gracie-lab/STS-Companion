{
  "name": "Lesson",
  "type": "object",
  "properties": {
    "title": {
      "type": "string",
      "description": "Lesson title"
    },
    "week_number": {
      "type": "integer",
      "description": "Week number in the study series"
    },
    "memory_verse": {
      "type": "string",
      "description": "Memory verse text with reference"
    },
    "scripture_references": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "List of Bible references for the lesson"
    },
    "introduction": {
      "type": "string",
      "description": "Lesson introduction text"
    },
    "section_1": {
      "type": "string",
      "description": "First main section content"
    },
    "section_2": {
      "type": "string",
      "description": "Second main section content"
    },
    "section_3": {
      "type": "string",
      "description": "Third main section content"
    },
    "section_4": {
      "type": "string",
      "description": "Fourth main section content"
    },
    "section_5": {
      "type": "string",
      "description": "Fifth main section content"
    },
    "questions_for_review": {
      "type": "string",
      "description": "Review questions text"
    },
    "quiz_questions": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "question": {
            "type": "string"
          },
          "options": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "correct_answer": {
            "type": "integer",
            "description": "Index of correct answer (0-based)"
          }
        }
      },
      "description": "Multiple choice quiz questions"
    },
    "audio_url": {
      "type": "string",
      "description": "URL to teaching audio file"
    },
    "is_published": {
      "type": "boolean",
      "default": false,
      "description": "Whether lesson is published and visible to users"
    },
    "publish_date": {
      "type": "string",
      "format": "date",
      "description": "Date when lesson should be available"
    },
    "cached_scriptures": {
      "type": "object",
      "description": "Pre-fetched scripture texts mapped by reference for instant display",
      "additionalProperties": {
        "type": "string"
      }
    }
  },
  "required": [
    "title",
    "week_number"
  ],
  "rls": {
    "read": {},
    "write": {
      "user_condition": {
        "role": "admin"
      }
    }
  }
}