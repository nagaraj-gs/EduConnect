import streamlit as st
import google.generativeai as genai

# Configure Gemini API
genai.configure(api_key="AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE")
model = genai.GenerativeModel("gemini-2.0-flash")

st.title("🧠 AI Note Summarizer")

uploaded_file = st.file_uploader("Upload your lecture notes (TXT, PDF)", type=["txt"])
if uploaded_file:
    text = uploaded_file.read().decode("utf-8")
    with st.spinner("Summarizing..."):
        response = model.generate_content(f"Summarize the following notes:\n\n{text}")
        st.subheader("📘 Summary")
        st.write(response.text) 