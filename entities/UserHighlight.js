{
  "name": "UserHighlight",
  "type": "object",
  "properties": {
    "lesson_id": {
      "type": "string",
      "description": "ID of the lesson containing the highlight"
    },
    "user_email": {
      "type": "string",
      "description": "Email of the user who made the highlight"
    },
    "section_id": {
      "type": "string",
      "description": "ID of the lesson section (e.g., 'introduction', 'section_1')"
    },
    "start_offset": {
      "type": "integer",
      "description": "The starting character index of the highlight within the section's content"
    },
    "end_offset": {
      "type": "integer",
      "description": "The ending character index of the highlight within the section's content"
    },
    "color": {
      "type": "string",
      "description": "The color of the highlight (e.g., 'yellow', 'blue')"
    },
    "text_content": {
      "type": "string",
      "description": "The actual text content that was highlighted"
    }
  },
  "required": [
    "lesson_id",
    "user_email",
    "section_id",
    "start_offset",
    "end_offset",
    "color",
    "text_content"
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