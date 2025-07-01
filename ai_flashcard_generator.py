import streamlit as st
import google.generativeai as genai

# Configure Gemini API
genai.configure(api_key="AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE")
model = genai.GenerativeModel("gemini-2.0-flash")

st.title("🃏 AI Flashcard Generator")
st.write("Paste your summarized notes, and get optimized flashcards in a Q&A format.")

subject = st.text_input("Enter the subject/topic (optional):")
notes_input = st.text_area("Paste your summarized notes below:")

if st.button("Generate Flashcards") and notes_input:
    with st.spinner("Generating detailed flashcards..."):
        prompt = f"""
        Convert the following notes into 5 optimized Q&A flashcards.

        - Focus on key concepts, definitions, and facts.
        - Format each flashcard as:
          Q: [Question]
          A: [Answer]
        - Make questions clear and answers precise.
        - Each Q&A should be 2-3 sentences maximum.
        {'Subject: ' + subject if subject else ''}

        Notes:
        {notes_input}
        """

        response = model.generate_content(prompt)
        raw_flashcards = response.text.strip()

        # Basic parsing of Q & A pairs
        flashcard_blocks = raw_flashcards.split("Q:")
        st.subheader("🗂️ Generated Flashcards")
        for i, block in enumerate(flashcard_blocks[1:], 1):
            qa_parts = block.strip().split("A:")
            if len(qa_parts) == 2:
                question = qa_parts[0].strip()
                answer = qa_parts[1].strip()
                with st.expander(f"Flashcard {i}: {question}"):
                    st.markdown(f"**Q:** {question}")
                    st.markdown(f"**A:** {answer}")
            else:
                st.markdown(f"⚠️ Could not parse flashcard {i}. Content:\n{block}") 