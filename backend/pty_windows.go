//go:build windows

package main

import (
	"github.com/UserExistsError/conpty"
)

type windowsPTY struct {
	cpty *conpty.ConPty
}

func newPTY(workdir string) (PTY, error) {
	cpty, err := conpty.Start("powershell.exe", conpty.ConPtyWorkDir(workdir))
	if err != nil {
		return nil, err
	}
	return &windowsPTY{cpty: cpty}, nil
}

func (p *windowsPTY) Read(buf []byte) (int, error) {
	return p.cpty.Read(buf)
}

func (p *windowsPTY) Write(data []byte) (int, error) {
	return p.cpty.Write(data)
}

func (p *windowsPTY) Resize(cols, rows int) error {
	return p.cpty.Resize(cols, rows)
}

func (p *windowsPTY) Close() error {
	return p.cpty.Close()
}
