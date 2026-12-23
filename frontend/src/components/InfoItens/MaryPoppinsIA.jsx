import React, { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    carregarMaryIA,
    enviarMensagemMary,
    limparChatMary,
    alternarItemLista,
    concluirListaCompras
} from '../../services/api';
import './MaryPoppinsIAModule.css';

export default function MaryPoppinsIA() {
    const [input, setInput] = useState('');
    const [abaAtiva, setAbaAtiva] = useState('chat'); // 'chat' | 'lista'
    const chatFimRef = useRef(null);
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['mary-ia'],
        queryFn: carregarMaryIA
    });

    const mensagens = data?.mensagens || [];
    const listaAtiva = data?.lista_ativa || null;

    const enviarMutation = useMutation({
        mutationFn: enviarMensagemMary,
        onSuccess: (res) => {
            queryClient.setQueryData(['mary-ia'], (old) => ({
                mensagens: [...(old?.mensagens || []), res.usuario, res.mary],
                lista_ativa: res.lista_ativa
            }));
            setInput('');
        }
    });

    const toggleItemMutation = useMutation({
        mutationFn: alternarItemLista,
        onSuccess: (novaLista) => {
            queryClient.setQueryData(['mary-ia'], (old) => ({
                ...old,
                lista_ativa: novaLista
            }));
        }
    });

    const concluirMutation = useMutation({
        mutationFn: concluirListaCompras,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['mary-ia'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            queryClient.invalidateQueries({ queryKey: ['itens'] });
            queryClient.invalidateQueries({ queryKey: ['itens_grafico'] });
        }
    });

    const limparMutation = useMutation({
        mutationFn: limparChatMary,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mary-ia'] })
    });

    useEffect(() => {
        chatFimRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [mensagens.length, enviarMutation.isPending]);

    const handleEnviar = (textoCustom) => {
        const texto = (textoCustom ?? input).trim();
        if (!texto || enviarMutation.isPending) return;
        enviarMutation.mutate(texto);
    };

    const sugestoesRapidas = [
        'Analise meu estoque e monte uma lista inteligente para 30 dias',
        'Vou fazer compras hoje com R$ 150, o que devo priorizar?',
        'Pesquise e compare os preços dos itens em baixo estoque'
    ];

    return (
        <div className="mary-poppins-container">
            <div className="mary-poppins-header">
                <span className="mary-poppins-titulo">Mary Poppins IA</span>
                <div className="mary-tabs-actions">
                    <button
                        type="button"
                        onClick={() => setAbaAtiva('chat')}
                        className={abaAtiva === 'chat' ? 'tab-btn ativo' : 'tab-btn'}
                    >
                        Chat
                    </button>
                    <button
                        type="button"
                        onClick={() => setAbaAtiva('lista')}
                        className={abaAtiva === 'lista' ? 'tab-btn ativo' : 'tab-btn'}
                    >
                        Lista ({listaAtiva?.itens?.length || 0})
                    </button>
                    <button
                        type="button"
                        onClick={() => limparMutation.mutate()}
                        disabled={limparMutation.isPending}
                        className="tab-btn tab-btn-limpar"
                    >
                        Limpar
                    </button>
                </div>
            </div>

            {abaAtiva === 'chat' ? (
                <div className="mary-poppins-body">
                    <div className="mary-sugestoes">
                        {sugestoesRapidas.map((sugestao, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => handleEnviar(sugestao)}
                                disabled={enviarMutation.isPending}
                                className="sugestao-chip"
                            >
                                {sugestao}
                            </button>
                        ))}
                    </div>

                    <div className="mary-mensagens">
                        {isLoading && <p className="mary-estado-texto">Carregando histórico...</p>}

                        {!isLoading && mensagens.length === 0 && (
                            <p className="mary-boas-vindas">
                                Olá! Eu analiso seu estoque, prevejo o que vai acabar em breve e comparo preços na internet. Como posso ajudar hoje?
                            </p>
                        )}

                        {mensagens.map((m) => (
                            <div
                                key={m.id}
                                className={`msg-balao ${m.papel === 'user' ? 'msg-user' : 'msg-ia'}`}
                            >
                                <pre className="msg-conteudo">{m.conteudo}</pre>
                            </div>
                        ))}

                        {enviarMutation.isPending && (
                            <div className="msg-balao msg-ia msg-carregando">
                                Mary está analisando seu estoque e preços...
                            </div>
                        )}

                        {enviarMutation.isError && (
                            <div className="msg-balao msg-erro">
                                {enviarMutation.error?.message || 'Não foi possível enviar a mensagem.'}
                            </div>
                        )}

                        <div ref={chatFimRef} />
                    </div>

                    <form
                        className="mary-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleEnviar();
                        }}
                    >
                        <input
                            type="text"
                            className="mary-input"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Peça uma lista de compras, comparação de preços ou análise..."
                        />
                        <button
                            type="submit"
                            className="mary-btn-enviar"
                            disabled={enviarMutation.isPending || !input.trim()}
                        >
                            Enviar
                        </button>
                    </form>
                </div>
            ) : (
                <div className="mary-lista-container">
                    {!listaAtiva ? (
                        <p className="mary-lista-vazia">
                            Nenhuma lista ativa ainda. Peça para a Mary montar uma no Chat!
                        </p>
                    ) : (
                        <>
                            <div className="mary-lista-resumo">
                                <h3 className="mary-lista-titulo">{listaAtiva.titulo}</h3>
                                <p className="mary-lista-total">
                                    Total estimado: <strong>R$ {listaAtiva.total_estimado}</strong>
                                </p>
                            </div>

                            <ul className="mary-lista-itens">
                                {listaAtiva.itens.map((item) => (
                                    <li key={item.id} className="mary-lista-item">
                                        <label className="mary-item-label">
                                            <input
                                                type="checkbox"
                                                className="mary-item-checkbox"
                                                checked={item.comprado}
                                                onChange={() => toggleItemMutation.mutate(item.id)}
                                            />
                                            <span className={`mary-item-texto ${item.comprado ? 'comprado' : ''}`}>
                                                <span className="mary-item-nome">
                                                    {item.quantidade}x {item.nome} — R$ {item.preco_estimado}
                                                </span>
                                                {item.motivo && (
                                                    <small className="mary-item-motivo">{item.motivo}</small>
                                                )}
                                            </span>
                                        </label>

                                        {item.link_oferta && (
                                            <a
                                                href={item.link_oferta}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mary-item-link"
                                            >
                                                {item.loja_sugerida || 'Ver oferta'}
                                            </a>
                                        )}
                                    </li>
                                ))}
                            </ul>

                            <button
                                type="button"
                                className="mary-btn-concluir"
                                onClick={() => concluirMutation.mutate(listaAtiva.id)}
                                disabled={concluirMutation.isPending}
                            >
                                {concluirMutation.isPending
                                    ? 'Atualizando estoque...'
                                    : 'Concluir compra e repor itens marcados no estoque'}
                            </button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
