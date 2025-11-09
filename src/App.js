import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:8000/predict';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_API_KEY = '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';

function KuePredictor() {
    const [imageFile, setImageFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    
    // State untuk chatbot
    const [chatOpen, setChatOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState([]);
    const [userInput, setUserInput] = useState('');
    const [chatLoading, setChatLoading] = useState(false);
    const chatEndRef = useRef(null);

    // Auto-scroll ke pesan terbaru
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatMessages]);

    // 1. Mengelola perubahan file input dan membuat preview
    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file) {
            setImageFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            setResult(null);
            setError(null);
        }
    };

    // 2. Mengirim data ke API
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!imageFile) {
            alert('Pilih gambar kue terlebih dahulu!');
            return;
        }

        setLoading(true);
        setError(null);

        const formData = new FormData();
        formData.append('file', imageFile);

        try {
            const response = await axios.post(API_URL, formData);
            setResult(response.data);
            
            // Otomatis buka chatbot setelah prediksi berhasil
            if (!chatOpen) {
                setChatOpen(true);
            }
            
        } catch (err) {
            console.error("Gagal melakukan prediksi:", err);
            const message = err.response?.data?.detail || err.message || "Terjadi kesalahan saat menghubungi server API.";
            setError(message);
            setResult(null);
        } finally {
            setLoading(false);
        }
    };

    // 3. Fungsi untuk chatbot - DIKOREKSI untuk DeepSeek
    const sendMessage = async () => {
        if (!userInput.trim() || chatLoading) return;

        const newMessage = { role: 'user', content: userInput };
        const updatedMessages = [...chatMessages, newMessage];
        setChatMessages(updatedMessages);
        setUserInput('');
        setChatLoading(true);

        try {
            // Konteks khusus tentang kue tradisional Indonesia
            const systemPrompt = `Anda adalah asisten ahli kue tradisional Indonesia. 
            Anda membantu pengguna dengan informasi tentang berbagai kue tradisional, 
            resep, tips membuat, dan sejarah kue-kue nusantara. 
            Gunakan bahasa Indonesia yang ramah dan informatif. 
            Jika ada pertanyaan di luar topik kue tradisional Indonesia, 
            dengan sopan arahkan kembali ke topik utama.`;

            const response = await fetch(OPENROUTER_API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                    'HTTP-Referer': window.location.origin,
                    'X-Title': 'Kue Tradisional Indonesia'
                },
                body: JSON.stringify({
                    model: 'deepseek/deepseek-chat', // Model DeepSeek yang benar
                    messages: [
                        { role: 'system', content: systemPrompt },
                        ...updatedMessages
                    ],
                    max_tokens: 1000,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Error response:', errorData);
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('API Response:', data); // Untuk debugging
            
            if (data.choices && data.choices[0] && data.choices[0].message) {
                const botMessage = { 
                    role: 'assistant', 
                    content: data.choices[0].message.content 
                };
                setChatMessages(prev => [...prev, botMessage]);
            } else {
                throw new Error('Format respons tidak sesuai: ' + JSON.stringify(data));
            }

        } catch (error) {
            console.error('Error dengan chatbot:', error);
            const errorMessage = { 
                role: 'assistant', 
                content: `Maaf, terjadi error: ${error.message}. Silakan coba lagi nanti.` 
            };
            setChatMessages(prev => [...prev, errorMessage]);
        } finally {
            setChatLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const startChatWithPrediction = () => {
        if (result) {
            const initialMessage = `Halo! Saya melihat Anda sedang mencari informasi tentang ${result.prediction}. Ada yang bisa saya bantu mengenai kue ini?`;
            setChatMessages([{ role: 'assistant', content: initialMessage }]);
            setChatOpen(true);
        }
    };

    // Fungsi untuk mereset chat
    const resetChat = () => {
        setChatMessages([]);
    };

    return (
        <div style={styles.container}>
            {/* Header dengan tema Indonesia */}
            <header style={styles.header}>
                <div style={styles.headerDecoration}>
                    <div style={styles.batikPattern}></div>
                    <h1 style={styles.title}>🍰 Rasa Nusantara 🍰</h1>
                    <p style={styles.subtitle}>Mengenal Keindahan Kue Tradisional Indonesia</p>
                    <div style={styles.batikPattern}></div>
                </div>
            </header>
            
            {/* Main Content */}
            <div style={styles.mainContent}>
                <div style={styles.uploadCard}>
                    <h2 style={styles.cardTitle}>Unggah Foto Kue</h2>
                    <p style={styles.cardDescription}>
                        Unggah foto kue tradisional Indonesia untuk mengetahui jenis, deskripsi, dan resepnya
                    </p>
                    
                    <form onSubmit={handleSubmit}>
                        <input 
                            type="file" 
                            onChange={handleFileChange} 
                            accept="image/*" 
                            id="file-upload"
                            style={{display: 'none'}}
                        />
                        <label htmlFor="file-upload" style={styles.uploadButton}>
                            {imageFile ? `📷 ${imageFile.name}` : '📁 Pilih Gambar Kue'}
                        </label>
                        
                        {previewUrl && (
                            <div style={styles.preview}>
                                <img 
                                    src={previewUrl} 
                                    alt="Preview Kue" 
                                    style={styles.previewImage} 
                                />
                            </div>
                        )}

                        <button 
                            type="submit" 
                            disabled={loading || !imageFile}
                            style={{
                                ...styles.predictButton,
                                ...(loading || !imageFile ? styles.predictButtonDisabled : {})
                            }}
                        >
                            {loading ? '🔮 Sedang Menganalisis...' : '🍥 Identifikasi Kue'}
                        </button>
                    </form>
                </div>

                {/* Result Section */}
                {result && (
                    <div style={styles.resultCard}>
                        <div style={styles.resultHeader}>
                            <h2 style={styles.predictionText}>🎉 {result.prediction}</h2>
                            <p style={styles.confidence}>Tingkat Keyakinan: {result.confidence}</p>
                        </div>
                        
                        <div style={styles.infoGrid}>
                            <div style={styles.infoCard}>
                                <h3>📖 Tentang {result.prediction}</h3>
                                <p>{result.description}</p>
                            </div>
                            
                            <div style={styles.infoCard}>
                                <h3>👩‍🍳 Cara Membuat</h3>
                                <ol style={styles.recipeList}>
                                    {result.recipe && result.recipe.map((step, index) => (
                                        <li key={index} style={styles.recipeItem}>
                                            <span style={styles.recipeStep}>{step}</span>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>

                        <button 
                            onClick={startChatWithPrediction}
                            style={styles.chatPromptButton}
                        >
                            💬 Tanya lebih lanjut tentang {result.prediction}
                        </button>
                    </div>
                )}

                {error && (
                    <div style={styles.errorCard}>
                        <p style={styles.errorMessage}>❌ {error}</p>
                    </div>
                )}
            </div>

            {/* Chatbot Floating Button */}
            <button 
                onClick={() => setChatOpen(!chatOpen)}
                style={styles.chatbotButton}
            >
                {chatOpen ? '✕' : '💬'}
            </button>

            {/* Chatbot Interface */}
            {chatOpen && (
                <div style={styles.chatbotContainer}>
                    <div style={styles.chatbotHeader}>
                        <h3>👨‍🍳 Ahli Kue Nusantara</h3>
                        <div>
                            <button 
                                onClick={resetChat}
                                style={styles.resetButton}
                                title="Reset Chat"
                            >
                                🔄
                            </button>
                            <button 
                                onClick={() => setChatOpen(false)}
                                style={styles.closeButton}
                            >
                                ✕
                            </button>
                        </div>
                    </div>
                    
                    <div style={styles.chatMessages}>
                        {chatMessages.length === 0 && (
                            <div style={styles.welcomeMessage}>
                                <p>Halo! Saya ahli kue tradisional Indonesia. 👨‍🍳</p>
                                <p>Ada yang ingin Anda tanyakan tentang kue tradisional nusantara?</p>
                            </div>
                        )}
                        
                        {chatMessages.map((message, index) => (
                            <div 
                                key={index} 
                                style={{
                                    ...styles.message,
                                    ...(message.role === 'user' ? styles.userMessage : styles.botMessage)
                                }}
                            >
                                {message.content}
                            </div>
                        ))}
                        
                        {chatLoading && (
                            <div style={styles.loadingMessage}>
                                <div style={styles.typingIndicator}>
                                    <span style={styles.typingDot}></span>
                                    <span style={styles.typingDot}></span>
                                    <span style={styles.typingDot}></span>
                                </div>
                            </div>
                        )}
                        <div ref={chatEndRef} />
                    </div>
                    
                    <div style={styles.chatInputContainer}>
                        <textarea
                            value={userInput}
                            onChange={(e) => setUserInput(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Tanya tentang kue tradisional Indonesia..."
                            style={styles.chatInput}
                            rows="2"
                            disabled={chatLoading}
                        />
                        <button 
                            onClick={sendMessage}
                            disabled={chatLoading || !userInput.trim()}
                            style={{
                                ...styles.sendButton,
                                ...(chatLoading || !userInput.trim() ? styles.sendButtonDisabled : {})
                            }}
                        >
                            📤
                        </button>
                    </div>
                </div>
            )}

            {/* Footer */}
            <footer style={styles.footer}>
                <p>🍃 Melestarikan Warisan Kuliner Nusantara 🍃</p>
            </footer>
        </div>
    );
}

// Styling
const styles = {
    container: {
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '20px',
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        background: 'linear-gradient(135deg, #fff5e6 0%, #ffe8cc 100%)',
        minHeight: '100vh',
        position: 'relative'
    },
    header: {
        textAlign: 'center',
        marginBottom: '40px',
    },
    headerDecoration: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '20px',
        padding: '20px 0'
    },
    batikPattern: {
        width: '60px',
        height: '4px',
        background: 'linear-gradient(90deg, #d4af37, #c19b2a, #d4af37)',
        borderRadius: '2px'
    },
    title: {
        color: '#8B4513',
        fontSize: '2.5em',
        margin: '0',
        textShadow: '2px 2px 4px rgba(139, 69, 19, 0.1)',
    },
    subtitle: {
        color: '#654321',
        fontSize: '1.1em',
        marginTop: '10px',
        fontStyle: 'italic'
    },
    mainContent: {
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        alignItems: 'center'
    },
    uploadCard: {
        background: 'white',
        padding: '30px',
        borderRadius: '20px',
        boxShadow: '0 8px 32px rgba(139, 69, 19, 0.1)',
        border: '1px solid #ffe8cc',
        width: '100%',
        maxWidth: '600px',
        textAlign: 'center'
    },
    cardTitle: {
        color: '#8B4513',
        marginBottom: '10px',
        fontSize: '1.8em'
    },
    cardDescription: {
        color: '#666',
        marginBottom: '20px',
        lineHeight: '1.5'
    },
    uploadButton: {
        display: 'inline-block',
        backgroundColor: '#d4af37',
        color: 'white',
        padding: '12px 24px',
        borderRadius: '50px',
        cursor: 'pointer',
        margin: '15px 0',
        border: 'none',
        fontSize: '16px',
        fontWeight: '600',
        transition: 'all 0.3s ease',
        boxShadow: '0 4px 15px rgba(212, 175, 55, 0.3)'
    },
    preview: {
        margin: '20px 0'
    },
    previewImage: {
        width: '250px',
        height: '250px',
        objectFit: 'cover',
        borderRadius: '15px',
        border: '3px solid #d4af37',
        boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
    },
    predictButton: {
        backgroundColor: '#8B4513',
        color: 'white',
        border: 'none',
        padding: '15px 30px',
        borderRadius: '50px',
        cursor: 'pointer',
        fontSize: '16px',
        fontWeight: '600',
        marginTop: '15px',
        width: '100%',
        transition: 'all 0.3s ease',
        boxShadow: '0 4px 15px rgba(139, 69, 19, 0.3)'
    },
    predictButtonDisabled: {
        opacity: 0.5,
        cursor: 'not-allowed'
    },
    resultCard: {
        background: 'white',
        padding: '30px',
        borderRadius: '20px',
        boxShadow: '0 8px 32px rgba(139, 69, 19, 0.1)',
        border: '1px solid #ffe8cc',
        width: '100%',
        maxWidth: '800px'
    },
    resultHeader: {
        textAlign: 'center',
        marginBottom: '30px',
        paddingBottom: '20px',
        borderBottom: '2px dashed #d4af37'
    },
    predictionText: {
        color: '#8B4513',
        fontSize: '2em',
        margin: '0'
    },
    confidence: {
        color: '#d4af37',
        fontWeight: '600',
        fontSize: '1.1em'
    },
    infoGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '20px',
        marginBottom: '20px'
    },
    infoCard: {
        backgroundColor: '#fff9f0',
        padding: '20px',
        borderRadius: '15px',
        border: '1px solid #ffe8cc'
    },
    recipeList: {
        paddingLeft: '20px',
        margin: '0'
    },
    recipeItem: {
        marginBottom: '10px',
        lineHeight: '1.5'
    },
    recipeStep: {
        color: '#555'
    },
    chatPromptButton: {
        backgroundColor: '#d4af37',
        color: 'white',
        border: 'none',
        padding: '12px 24px',
        borderRadius: '50px',
        cursor: 'pointer',
        fontSize: '14px',
        fontWeight: '600',
        width: '100%',
        transition: 'all 0.3s ease'
    },
    errorCard: {
        background: '#ffe6e6',
        padding: '20px',
        borderRadius: '15px',
        border: '1px solid #ffcccc',
        width: '100%',
        maxWidth: '600px',
        textAlign: 'center'
    },
    errorMessage: {
        color: '#d63031',
        margin: '0'
    },
    chatbotButton: {
        position: 'fixed',
        bottom: '30px',
        right: '30px',
        width: '60px',
        height: '60px',
        borderRadius: '50%',
        backgroundColor: '#d4af37',
        color: 'white',
        border: 'none',
        fontSize: '24px',
        cursor: 'pointer',
        boxShadow: '0 4px 20px rgba(212, 175, 55, 0.4)',
        zIndex: 1000,
        transition: 'all 0.3s ease'
    },
    chatbotContainer: {
        position: 'fixed',
        bottom: '100px',
        right: '30px',
        width: '400px',
        height: '600px',
        backgroundColor: 'white',
        borderRadius: '20px',
        boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1000,
        border: '2px solid #d4af37'
    },
    chatbotHeader: {
        backgroundColor: '#8B4513',
        color: 'white',
        padding: '15px 20px',
        borderRadius: '20px 20px 0 0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    resetButton: {
        background: 'none',
        border: 'none',
        color: 'white',
        fontSize: '16px',
        cursor: 'pointer',
        marginRight: '10px',
        padding: '5px'
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: 'white',
        fontSize: '18px',
        cursor: 'pointer',
        padding: '5px'
    },
    chatMessages: {
        flex: 1,
        padding: '20px',
        overflowY: 'auto',
        backgroundColor: '#fffdf9'
    },
    welcomeMessage: {
        textAlign: 'center',
        color: '#666',
        fontStyle: 'italic',
        marginBottom: '20px',
        lineHeight: '1.5'
    },
    message: {
        marginBottom: '15px',
        padding: '12px 16px',
        borderRadius: '18px',
        maxWidth: '80%',
        lineHeight: '1.4',
        wordWrap: 'break-word'
    },
    userMessage: {
        backgroundColor: '#d4af37',
        color: 'white',
        marginLeft: 'auto',
        borderBottomRightRadius: '5px'
    },
    botMessage: {
        backgroundColor: '#f0f0f0',
        color: '#333',
        marginRight: 'auto',
        borderBottomLeftRadius: '5px'
    },
    loadingMessage: {
        display: 'flex',
        alignItems: 'center',
        marginBottom: '15px'
    },
    typingIndicator: {
        display: 'flex',
        gap: '4px',
        padding: '12px 16px',
        backgroundColor: '#f0f0f0',
        borderRadius: '18px',
        borderBottomLeftRadius: '5px'
    },
    typingDot: {
        height: '8px',
        width: '8px',
        borderRadius: '50%',
        backgroundColor: '#999',
        animation: 'typing 1s infinite ease-in-out'
    },
    chatInputContainer: {
        display: 'flex',
        padding: '15px',
        borderTop: '1px solid #eee',
        gap: '10px',
        alignItems: 'flex-end'
    },
    chatInput: {
        flex: 1,
        padding: '12px',
        border: '1px solid #ddd',
        borderRadius: '20px',
        resize: 'none',
        fontFamily: 'inherit',
        fontSize: '14px',
        outline: 'none'
    },
    sendButton: {
        backgroundColor: '#d4af37',
        color: 'white',
        border: 'none',
        borderRadius: '50%',
        width: '40px',
        height: '40px',
        cursor: 'pointer',
        fontSize: '16px',
        transition: 'all 0.3s ease'
    },
    sendButtonDisabled: {
        opacity: 0.5,
        cursor: 'not-allowed'
    },
    footer: {
        textAlign: 'center',
        marginTop: '40px',
        padding: '20px',
        color: '#8B4513',
        borderTop: '1px solid #ffe8cc'
    }
};

// Tambahkan CSS untuk animasi typing
const style = document.createElement('style');
style.textContent = `
    @keyframes typing {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-5px); }
    }
`;
document.head.appendChild(style);

export default KuePredictor;